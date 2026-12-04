'use strict'

/**
 * Pictures of pages as one MSQ text, a page each, in their order, separated
 * by `====next page====`. Each picture is what `translateImageToMsq` takes,
 * or a PDF's bytes, whose pages all come in turn (in a browser; pdf.js comes
 * with `omrModels`, or as `options.pdfjs`).
 *
 * Options are those of `translateImageToMsq`, plus:
 *
 *   - `dpi`: what PDF pages are drawn at, 300 by default;
 *   - `names`: a name for each picture, for the readings;
 *   - `onProgress({ stage, ratio, page, pages })`: `page` counts from 1 over
 *     the pages found so far; `ratio` is over all of them.
 *
 * Each page is read on its own. Printed music restates its clefs and key at
 * every system, so a page does not need the one before it; a tie or slur that
 * goes over a page turn is cut there, as at a line end.
 *
 * Returns `{ msqText, pages }`, `pages` holding what `translateImageToMsq`
 * returns for each page.
 */

import detectImageFormat from '#msq/omr/input/detectImageFormat.js'
import renderPdfPagesToGrayscale from '#msq/omr/input/renderPdfPagesToGrayscale.js'
import serializeMultiplePages from '#msq/language/serializer/serializeMultiplePages.js'
import translateImageToMsq from '#msq/omr/translateImageToMsq.js'

export default async function translateImagesToMsqPages (pictures, options = {}) {
  const { omrModels, dpi = 300, names = [], onProgress, signal } = options
  const pdfjs = options.pdfjs ?? omrModels?.pdfjs ?? null
  const pageImages = []
  for (const [ index, picture ] of [ ...pictures ].entries()) {
    signal?.throwIfAborted()
    const bytes = await bytesOf(picture)
    if (bytes && detectImageFormat(bytes) === 'pdf') {
      if (!pdfjs) {
        throw new Error('A PDF needs pdf.js, which loads in a browser only: give its pages as images in Node.js')
      }
      onProgress?.({ stage: 'drawing PDF pages', ratio: 0, page: pageImages.length + 1, pages: null })
      const drawn = await renderPdfPagesToGrayscale(bytes, { pdfjs, dpi, createCanvas: options.createCanvas ?? null })
      drawn.forEach((image, pageIndex) => pageImages.push({ picture: image, name: `${names[index] ?? 'pdf'} page ${pageIndex + 1}` }))
    } else {
      pageImages.push({ picture: bytes ?? picture, name: names[index] ?? null })
    }
  }
  const pages = []
  for (const [ index, { picture, name } ] of pageImages.entries()) {
    pages.push(await translateImageToMsq(picture, {
      ...options,
      name,
      onProgress: ({ stage, ratio }) => onProgress?.({
        stage,
        ratio: (index + ratio) / pageImages.length,
        page: index + 1,
        pages: pageImages.length
      })
    }))
  }
  const msqText = serializeMultiplePages(
    pages.map((page) => page.pageSchema),
    pages.map(() => ({})),
    pages.map(() => ({})),
    // A page after the first starts with the empty line after the delimiter, which its comments count.
    pages.map((page, index) => index === 0
      ? page.comments
      : page.comments.map((comment) => ({
        ...comment,
        startLineNumber: comment.startLineNumber + 1,
        endLineNumber: comment.endLineNumber + 1
      })))
  )
  return { msqText, pages }
}

/* A picture's bytes when it has bytes to look at; null for a decoded image or an ImageBitmap. */
async function bytesOf (picture) {
  if (picture instanceof Uint8Array) {
    return picture
  }
  if (picture instanceof ArrayBuffer) {
    return new Uint8Array(picture)
  }
  if (typeof globalThis.Blob !== 'undefined' && picture instanceof globalThis.Blob) {
    return new Uint8Array(await picture.arrayBuffer())
  }
  return null
}
