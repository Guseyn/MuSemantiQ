'use strict'

/**
 * A grayscale image from interleaved pixels: `channels` is 1 (gray), 2 (gray
 * and alpha), 3 (RGB) or 4 (RGBA), as canvases and decoders hand them over.
 * Transparency is blended on white.
 */

import createGrayscaleImage from '#msq/omr/input/createGrayscaleImage.js'
import lumaOfRgb from '#msq/omr/input/lumaOfRgb.js'
import blendOnWhite from '#msq/omr/input/blendOnWhite.js'

export default function rgbaToGrayscale (pixels, width, height, channels) {
  const image = createGrayscaleImage(width, height)
  const { data } = image
  for (let index = 0, at = 0; index < data.length; index++, at += channels) {
    if (channels === 1) {
      data[index] = pixels[at]
    } else if (channels === 2) {
      data[index] = blendOnWhite(pixels[at], pixels[at + 1])
    } else {
      const gray = lumaOfRgb(pixels[at], pixels[at + 1], pixels[at + 2])
      data[index] = channels === 4 ? blendOnWhite(gray, pixels[at + 3]) : gray
    }
  }
  return image
}
