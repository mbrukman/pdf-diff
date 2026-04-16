# PDF diff

A simple web app to diff the text contents of 2 PDFs via text extraction.

## Implementation and privacy

Text is extracted client-side via [PDF.js][pdf-js] and a diff is presented on
the screen.

All processing is done client-side and data does not leave your computer. We
have no service for you to upload files to, so nothing is stored or logged
anywhere.

## How to use

First, you need to open the app. You have two options: hosted or local.

* **Hosted:** visit **https://mbrukman.github.io/pdf-diff/**

* **Local:**

  1. Clone or download this repo
  2. Open `index.html` in your browser (there's no build step)

Once you have opened the app in your browser:

1. Click on "Original Document" on the left, select and upload a PDF
1. Click on "Modified Document" on the right, select and upload a PDF
1. Click on the "Compare" button
1. Observe the diff

## Caveats

* Does not compare images or any other non-text data
* Does not OCR images to find text

## License

Apache 2.0; see [`LICENSE.txt`](LICENSE.txt) for details.

[pdf-js]: https://mozilla.github.io/pdf.js/
