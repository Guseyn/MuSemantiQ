'use strict'

/**
 * A grayscale image from the bytes of a JPEG file, baseline or progressive,
 * with the vendored decoder of jpeg-js (`src/omr/lib/jpeg-js`). Images larger
 * than 100 megapixels are refused rather than run out of memory.
 *
 * Returns the image with `exif`, the file's EXIF data, or null.
 */

import decode from '#msq/omr/lib/jpeg-js/decoder.js'
import rgbaToGrayscale from '#msq/omr/input/rgbaToGrayscale.js'
import findJpegExif from '#msq/omr/input/findJpegExif.js'

export default async function decodeJpegToGrayscale (bytes) {
  let decoded
  try {
    decoded = decode(bytes, { useTArray: true, formatAsRGBA: false, maxResolutionInMP: 100, maxMemoryUsageInMB: 1024 })
  } catch (error) {
    throw new Error(`The JPEG file cannot be read: ${error.message}`)
  }
  const image = rgbaToGrayscale(decoded.data, decoded.width, decoded.height, 3)
  return { ...image, exif: findJpegExif(bytes) }
}
