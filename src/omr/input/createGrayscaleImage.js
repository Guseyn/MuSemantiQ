'use strict'

/**
 * A grayscale image, the one shape every decoder here returns and everything
 * after it takes: `{ width, height, data }`, one byte a pixel, row by row from
 * the top, 0 black and 255 white. It starts white.
 */
export default function createGrayscaleImage (width, height) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
    throw new Error(`An image cannot be ${width}×${height} pixels`)
  }
  return { width, height, data: new Uint8Array(width * height).fill(255) }
}
