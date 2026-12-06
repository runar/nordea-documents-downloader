# Nordea Documents Downloader

A userscript that adds a "Last ned alle" button to the [Nordea
e-Boks](https://e-boks.nordea.no/privat/inbox.aspx) inbox, so you can download
all your documents at once instead of clicking each link.

Each file is named after the date it was received and its title, such as
`20260701 Kontoutskrift.pdf`, so the files sort by date in your downloads
folder.

## Installation

1. Install a userscript manager, such as
   [Userscripts](https://github.com/quoid/userscripts),
   [Tampermonkey](https://www.tampermonkey.net/), or
   [Violentmonkey](https://violentmonkey.github.io/).
2. Open
   [nordea-documents-downloader.user.js](https://raw.githubusercontent.com/runar/nordea-documents-downloader/main/nordea-documents-downloader.user.js)
   and confirm the installation.

The script updates automatically through your userscript manager, if you let
it.

## Usage

1. Log in to Nordea and open your e-Boks inbox.
2. Choose which documents to show, for example "Alt", a single year, or a
   search.
3. Click "Last ned alle" in the top right corner and confirm.

While the download is running, the button shows the progress. Click it again to
cancel the remaining downloads.

Your browser may ask once whether the site is allowed to download multiple
files. If your browser asks where to save each file, turn that setting off
before you start.

## How it works

The script only runs on the e-Boks inbox page. When you click the button, it:

- collects every document on the page that has a download link
- downloads them one at a time with your logged-in session, with a short pause
  between each
- saves each file as `YYYYMMDD Title`, with the file type the bank reports, and
  adds `(2)`, `(3)` and so on when two documents share the same date and title

Plain messages ("Beskjed") have no file attached and are skipped. If any
downloads fail, the script lists them when it is done.

## Limitations

- Only the documents shown on the current page are downloaded. Choose "Alt" to
  get everything.
- If your session times out during the download, the remaining files will fail.
  Log in again and download the rest.
- The script depends on the layout of the e-Boks page and may stop working if
  Nordea changes it.

## License

[MIT](LICENSE)

