'use strict'

/**
 * The pages of a PDF as grayscale images, drawn at `dpi` dots per inch (300 by
 * default, what the recognizer is tuned for), with pdf.js.
 *
 * pdf.js is not loaded here: the caller gives the module as `pdfjs` (in the
 * browser, the copy served with MSQ; see the OMR setup docs), and so decides
 * where its worker runs. Drawing needs a canvas: `OffscreenCanvas`, or a
 * document to make one in, or `createCanvas(width, height)` in `options`.
 *
 * `pages` picks pages by their numbers from 1; all of them by default.
 * `onPage(number, image)` is called as each page is done.
 */

import rgbaToGrayscale from '#msq/omr/input/rgbaToGrayscale.js'

export default async function renderPdfPagesToGrayscale (bytes, { pdfjs, dpi = 300, pages = null, createCanvas = null, onPage = null } = {}) {
  if (!pdfjs || typeof pdfjs.getDocument !== 'function') {
    throw new Error('Reading a PDF needs pdf.js: pass its module as options.pdfjs')
  }
  const makeCanvas = createCanvas || defaultCanvas()
  const loadingTask = pdfjs.getDocument({ data: bytes instanceof ArrayBuffer ? new Uint8Array(bytes) : bytes })
  try {
    return await drawPages(await loadingTask.promise, { dpi, pages, makeCanvas, onPage })
  } finally {
    // The document's own destroy() is gone from newer pdf.js; the loading task's is in all of them.
    await loadingTask.destroy()
  }
}

async function drawPages (pdf, { dpi, pages, makeCanvas, onPage }) {
  const numbers = pages || Array.from({ length: pdf.numPages }, (_, index) => index + 1)
  const images = []
  for (const number of numbers) {
    if (!Number.isInteger(number) || number < 1 || number > pdf.numPages) {
      throw new Error(`The PDF has ${pdf.numPages} pages, so there is no page ${number}`)
    }
    const page = await pdf.getPage(number)
    const viewport = page.getViewport({ scale: dpi / 72 })
    const width = Math.round(viewport.width)
    const height = Math.round(viewport.height)
    const canvas = makeCanvas(width, height)
    const context = canvas.getContext('2d', { willReadFrequently: true })
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, width, height)
    await page.render({ canvas, canvasContext: context, viewport }).promise
    const image = rgbaToGrayscale(context.getImageData(0, 0, width, height).data, width, height, 4)
    images.push(image)
    if (onPage) {
      onPage(number, image)
    }
    page.cleanup()
  }
  return images
}

function defaultCanvas () {
  if (globalThis.OffscreenCanvas) {
    return (width, height) => new globalThis.OffscreenCanvas(width, height)
  }
  if (globalThis.document) {
    return (width, height) => Object.assign(globalThis.document.createElement('canvas'), { width, height })
  }
  throw new Error('Drawing a PDF page needs a canvas: here, pass options.createCanvas(width, height)')
}
