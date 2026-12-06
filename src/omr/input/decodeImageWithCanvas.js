'use strict'

/**
 * A grayscale image from a picture the browser can open itself (a `Blob` or a
 * `File` of any format it knows, or an `ImageBitmap`), by drawing it on a
 * canvas. The browser applies the EXIF orientation as it draws.
 *
 * Only in a browser or a worker: it needs `createImageBitmap` and
 * `OffscreenCanvas` or a document to make a canvas in.
 */

import rgbaToGrayscale from '#msq/omr/input/rgbaToGrayscale.js'

export default async function decodeImageWithCanvas (picture) {
  if (typeof globalThis.createImageBitmap !== 'function') {
    throw new Error('This picture can only be opened in a browser, which can draw it on a canvas')
  }
  const bitmap = globalThis.ImageBitmap && picture instanceof globalThis.ImageBitmap
    ? picture
    : await globalThis.createImageBitmap(picture, { imageOrientation: 'from-image' })
  const canvas = globalThis.OffscreenCanvas
    ? new globalThis.OffscreenCanvas(bitmap.width, bitmap.height)
    : Object.assign(globalThis.document.createElement('canvas'), { width: bitmap.width, height: bitmap.height })
  const context = canvas.getContext('2d', { willReadFrequently: true })
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, bitmap.width, bitmap.height)
  context.drawImage(bitmap, 0, 0)
  const { data } = context.getImageData(0, 0, bitmap.width, bitmap.height)
  return rgbaToGrayscale(data, bitmap.width, bitmap.height, 4)
}
