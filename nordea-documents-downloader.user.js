// ==UserScript==
// @name         Nordea Documents Downloader
// @namespace    https://github.com/runar
// @version      1.0.0
// @description  Adds a button to the Nordea inbox that downloads every document on the page, named "YYYYMMDD Title.pdf".
// @author       runar
// @license      MIT
// @homepageURL  https://github.com/runar/nordea-documents-downloader
// @supportURL   https://github.com/runar/nordea-documents-downloader/issues
// @downloadURL  https://raw.githubusercontent.com/runar/nordea-documents-downloader/main/nordea-documents-downloader.user.js
// @updateURL    https://raw.githubusercontent.com/runar/nordea-documents-downloader/main/nordea-documents-downloader.user.js
// @match        https://e-boks.nordea.no/privat/inbox.aspx*
// @run-at       document-end
// @noframes
// @grant        none
// ==/UserScript==

(function () {
    "use strict";

    const DELAY_MS = 700;
    const TOOLTIP_IDLE = "Last ned alle dokumentene på denne siden";
    const TOOLTIP_RUNNING = "Klikk for å avbryte de gjenværende nedlastingene";

    let running = false;
    let cancelRequested = false;
    let abortController = null;

    // Collect every document on the page that has a "&dvm=save" link.
    function collectDocuments() {
        const docs = [];
        const items = document.querySelectorAll(".messages .items > div[class^=\"item\"]");

        items.forEach((item) => {
            const link = item.querySelector("a.document[href*=\"dvm=save\"]");
            if (!link) {
                return;
            }

            let date = "ukjent-dato";
            const received = item.querySelector(".received");
            if (received) {
                const match = received.textContent.match(/(\d{2})\.(\d{2})\.(\d{4})/);
                if (match) {
                    date = match[3] + match[2] + match[1];
                }
            }

            let title = link.textContent.trim();
            if (title === "") {
                title = "Dokument";
            }

            docs.push({ url: link.href, date: date, title: title });
        });

        return docs;
    }

    function cleanName(name) {
        return name.replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, " ").trim().slice(0, 150);
    }

    function extensionFrom(response) {
        const disposition = response.headers.get("Content-Disposition") || "";
        const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
        if (match) {
            const extension = decodeURIComponent(match[1]).split(".").pop();
            if (extension && extension.length <= 5) {
                return extension.toLowerCase();
            }
        }

        const type = (response.headers.get("Content-Type") || "").toLowerCase();
        if (type.includes("pdf")) {
            return "pdf";
        }
        if (type.includes("xml")) {
            return "xml";
        }
        if (type.includes("png")) {
            return "png";
        }
        if (type.includes("jpeg")) {
            return "jpg";
        }
        if (type.includes("plain")) {
            return "txt";
        }
        return "pdf";
    }

    function saveBlob(blob, filename) {
        const anchor = document.createElement("a");
        anchor.href = URL.createObjectURL(blob);
        anchor.download = filename;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        setTimeout(() => {
            URL.revokeObjectURL(anchor.href);
        }, 60000);
    }

    function sleep(ms) {
        return new Promise((resolve) => {
            setTimeout(resolve, ms);
        });
    }

    function cancelDownloads(button) {
        cancelRequested = true;
        button.textContent = "Avbryter …";
        if (abortController) {
            abortController.abort();
        }
    }

    async function downloadAll(button) {
        const docs = collectDocuments();
        if (!confirm("Last ned " + docs.length + " dokumenter?")) {
            return;
        }

        const usedNames = new Map();
        const failed = [];
        let downloaded = 0;

        running = true;
        cancelRequested = false;
        button.title = TOOLTIP_RUNNING;

        for (let i = 0; i < docs.length; i++) {
            if (cancelRequested) {
                break;
            }

            const doc = docs[i];
            button.textContent = "Laster ned " + (i + 1) + " / " + docs.length + " … (klikk for å avbryte)";
            abortController = new AbortController();

            try {
                const response = await fetch(doc.url, {
                    credentials: "include",
                    signal: abortController.signal
                });
                if (!response.ok) {
                    throw new Error("HTTP " + response.status);
                }

                const type = (response.headers.get("Content-Type") || "").toLowerCase();
                if (type.includes("text/html")) {
                    throw new Error("fikk en nettside i stedet for en fil (utlogget?)");
                }

                const blob = await response.blob();

                let baseName = cleanName(doc.date + " " + doc.title);
                const count = (usedNames.get(baseName) || 0) + 1;
                usedNames.set(baseName, count);
                if (count > 1) {
                    baseName += " (" + count + ")";
                }

                saveBlob(blob, baseName + "." + extensionFrom(response));
                downloaded++;
            } catch (error) {
                if (error.name === "AbortError") {
                    break;
                }
                console.error("Feilet:", doc, error);
                failed.push(doc.date + " " + doc.title + ": " + error.message);
            }

            if (!cancelRequested) {
                await sleep(DELAY_MS);
            }
        }

        abortController = null;
        running = false;
        button.title = TOOLTIP_IDLE;

        if (cancelRequested) {
            button.textContent = "Avbrutt – " + downloaded + " av " + docs.length + " lastet ned";
        } else {
            button.textContent = "Ferdig – " + downloaded + " av " + docs.length + " lastet ned";
        }

        if (failed.length > 0) {
            alert(failed.length + " feilet:\n\n" + failed.join("\n"));
        }
    }

    // Only add the button if there's something to download.
    const documentCount = collectDocuments().length;
    if (documentCount === 0) {
        return;
    }

    const style = document.createElement("style");
    style.textContent = `
        .eboks-download-all {
            position: fixed;
            top: 12px;
            right: 12px;
            z-index: 99999;
            display: flex;
            justify-content: center;
            align-items: center;
            min-width: 7.5rem;
            min-height: 40px;
            padding: 0.5rem 1rem;
            font-family: NordeaSansSmall, Arial, "Helvetica Neue", Helvetica, sans-serif;
            font-size: 16px;
            font-weight: 600;
            line-height: 1.6;
            white-space: nowrap;
            color: #fcfcfc;
            background-color: #00019f;
            border: 2px solid transparent;
            border-radius: 50px;
            cursor: pointer;
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
        }

        .eboks-download-all:hover {
            background-color: #0000ff;
        }

        .eboks-download-all:focus {
            outline: 4px solid #00019f;
        }
    `;
    document.head.appendChild(style);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "eboks-download-all";
    button.textContent = "Last ned alle (" + documentCount + ")";
    button.title = TOOLTIP_IDLE;

    button.addEventListener("click", () => {
        if (running) {
            cancelDownloads(button);
        } else {
            downloadAll(button);
        }
    });

    document.body.appendChild(button);
})();

