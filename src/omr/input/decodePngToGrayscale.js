'use strict'

/**
 * A grayscale image from the bytes of a PNG file: every colour type (gray,
 * RGB, palette, each with or without transparency), every bit depth (1 to 16)
 * and interlaced files. Transparency is blended on white. A damaged or cut-short
 * file is an error that says what is wrong.
 *
 * Returns the image with `exif`, the file's EXIF data when it has an `eXIf`
 * chunk (for its orientation), or null.
 */

import createGrayscaleImage from '#msq/omr/input/createGrayscaleImage.js'
import readPngChunks from '#msq/omr/input/readPngChunks.js'
import inflateZlib from '#msq/omr/input/inflateZlib.js'
import unfilterPngScanlines from '#msq/omr/input/unfilterPngScanlines.js'
import adam7Passes from '#msq/omr/input/adam7Passes.js'
import createPngPixelReader from '#msq/omr/input/createPngPixelReader.js'

const BIT_DEPTHS = { 0: [ 1, 2, 4, 8, 16 ], 2: [ 8, 16 ], 3: [ 1, 2, 4, 8 ], 4: [ 8, 16 ], 6: [ 8, 16 ] }
const CHANNELS = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }

export default async function decodePngToGrayscale (bytes) {
  const chunks = readPngChunks(bytes)
  const { width, height, bitDepth, colorType, interlace } = chunks.header
  if (!BIT_DEPTHS[colorType] || !BIT_DEPTHS[colorType].includes(bitDepth)) {
    throw new Error(`The PNG file has colour type ${colorType} with ${bitDepth}-bit samples, which PNG does not allow`)
  }
  if (interlace > 1) {
    throw new Error(`The PNG file is interlaced with method ${interlace}, which PNG does not define`)
  }
  if (colorType === 3 && !chunks.palette) {
    throw new Error('The PNG file has palette colours but no palette (PLTE)')
  }
  const image = createGrayscaleImage(width, height)
  const joined = new Uint8Array(chunks.data.reduce((sum, chunk) => sum + chunk.length, 0))
  chunks.data.reduce((at, chunk) => {
    joined.set(chunk, at)
    return at + chunk.length
  }, 0)
  const raw = await inflateZlib(joined)

  const bitsPerPixel = CHANNELS[colorType] * bitDepth
  const bytesPerPixel = Math.max(1, bitsPerPixel >> 3)
  const read = createPngPixelReader({ colorType, bitDepth, palette: chunks.palette, transparency: chunks.transparency })
  const passes = interlace === 1
    ? adam7Passes(width, height)
    : [ { x: 0, y: 0, stepX: 1, stepY: 1, columns: width, rows: height } ]
  let offset = 0
  for (const pass of passes) {
    if (pass.columns === 0 || pass.rows === 0) {
      continue
    }
    const stride = Math.ceil(pass.columns * bitsPerPixel / 8)
    const first = offset
    offset = unfilterPngScanlines(raw, offset, pass.rows, stride, bytesPerPixel)
    for (let row = 0; row < pass.rows; row++) {
      const start = first + row * (stride + 1) + 1
      const y = pass.y + row * pass.stepY
      for (let column = 0; column < pass.columns; column++) {
        image.data[y * width + pass.x + column * pass.stepX] = read(raw, start, column)
      }
    }
  }
  return { ...image, exif: chunks.exif }
}
