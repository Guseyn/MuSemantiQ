'use strict'

/**
 * A grayscale image (see `createGrayscaleImage`) from a picture of a page,
 * upright as the EXIF data of a photo says.
 *
 * `picture` is the file's bytes (`Uint8Array` or `ArrayBuffer`), or in a browser
 * a `Blob`, `File` or `ImageBitmap`. PNG and JPEG are decoded here, the same in
 * Node.js and in a browser. Other picture formats are opened by the browser
 * when there is one; in Node.js they are an error that names the format. A PDF
 * has pages: it goes to `renderPdfPagesToGrayscale`.
 */

import detectImageFormat from '#msq/omr/input/detectImageFormat.js'
import decodePngToGrayscale from '#msq/omr/input/decodePngToGrayscale.js'
import decodeJpegToGrayscale from '#msq/omr/input/decodeJpegToGrayscale.js'
import decodeImageWithCanvas from '#msq/omr/input/decodeImageWithCanvas.js'
import readExifOrientation from '#msq/omr/input/readExifOrientation.js'
import orientGrayscale from '#msq/omr/input/orientGrayscale.js'

const DECODERS = { png: decodePngToGrayscale, jpeg: decodeJpegToGrayscale }

export default async function decodeImageToGrayscale (picture) {
  if (globalThis.ImageBitmap && picture instanceof globalThis.ImageBitmap) {
    return decodeImageWithCanvas(picture)
  }
  const isBlob = typeof Blob !== 'undefined' && picture instanceof Blob
  const bytes = isBlob
    ? new Uint8Array(await picture.arrayBuffer())
    : picture instanceof ArrayBuffer ? new Uint8Array(picture) : picture
  if (!(bytes instanceof Uint8Array)) {
    throw new Error('A picture is given as its bytes (Uint8Array or ArrayBuffer), or in a browser as a Blob, File or ImageBitmap')
  }
  const format = detectImageFormat(bytes)
  if (format === 'pdf') {
    throw new Error('This is a PDF, which has pages: read it with renderPdfPagesToGrayscale')
  }
  if (DECODERS[format]) {
    const { exif, ...image } = await DECODERS[format](bytes)
    return orientGrayscale(image, readExifOrientation(exif))
  }
  if (typeof globalThis.createImageBitmap === 'function') {
    return decodeImageWithCanvas(isBlob ? picture : new Blob([ bytes ]))
  }
  throw new Error(format
    ? `${format.toUpperCase()} pictures are read only in a browser; here, give a PNG or a JPEG`
    : 'This is not a picture this can read: give a PNG or a JPEG (or a PDF to renderPdfPagesToGrayscale)')
}
