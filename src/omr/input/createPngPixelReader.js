'use strict'

/**
 * A function that reads one pixel of an unfiltered PNG row as a gray on white:
 * `read(bytes, rowStart, column)`. It is made once for an image's colour type
 * and bit depth, every one PNG has. Samples of 16 bits are taken by their high
 * byte; transparency (an alpha channel, or the one colour `tRNS` names) is
 * blended on white.
 */

import lumaOfRgb from '#msq/omr/input/lumaOfRgb.js'
import blendOnWhite from '#msq/omr/input/blendOnWhite.js'

const CHANNELS = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }

export default function createPngPixelReader ({ colorType, bitDepth, palette, transparency }) {
  const channels = CHANNELS[colorType]
  const mask = (1 << bitDepth) - 1
  const sample = bitDepth === 8
    ? (bytes, start, column, channel) => bytes[start + column * channels + channel]
    : bitDepth === 16
      ? (bytes, start, column, channel) => {
          const at = start + (column * channels + channel) * 2
          return (bytes[at] << 8) | bytes[at + 1]
        }
      : (bytes, start, column, channel) => {
          const bit = (column * channels + channel) * bitDepth
          return (bytes[start + (bit >> 3)] >> (8 - bitDepth - (bit & 7))) & mask
        }
  const toByte = bitDepth === 16
    ? (value) => value >> 8
    : bitDepth === 8 ? (value) => value : (value) => Math.round(value * 255 / mask)
  const sixteen = (at) => (transparency[at] << 8) | transparency[at + 1]

  if (colorType === 3) {
    const grays = new Uint8Array(256).fill(255)
    for (let index = 0; index < palette.length / 3; index++) {
      const alpha = transparency && index < transparency.length ? transparency[index] : 255
      grays[index] = blendOnWhite(lumaOfRgb(palette[index * 3], palette[index * 3 + 1], palette[index * 3 + 2]), alpha)
    }
    return (bytes, start, column) => grays[sample(bytes, start, column, 0)]
  }
  if (colorType === 0) {
    const hidden = transparency && transparency.length >= 2 ? sixteen(0) : -1
    return (bytes, start, column) => {
      const value = sample(bytes, start, column, 0)
      return value === hidden ? 255 : toByte(value)
    }
  }
  if (colorType === 4) {
    return (bytes, start, column) => blendOnWhite(toByte(sample(bytes, start, column, 0)), toByte(sample(bytes, start, column, 1)))
  }
  if (colorType === 2) {
    const hidden = transparency && transparency.length >= 6 ? [ sixteen(0), sixteen(2), sixteen(4) ] : null
    return (bytes, start, column) => {
      const red = sample(bytes, start, column, 0)
      const green = sample(bytes, start, column, 1)
      const blue = sample(bytes, start, column, 2)
      if (hidden && red === hidden[0] && green === hidden[1] && blue === hidden[2]) {
        return 255
      }
      return lumaOfRgb(toByte(red), toByte(green), toByte(blue))
    }
  }
  return (bytes, start, column) => blendOnWhite(
    lumaOfRgb(toByte(sample(bytes, start, column, 0)), toByte(sample(bytes, start, column, 1)), toByte(sample(bytes, start, column, 2))),
    toByte(sample(bytes, start, column, 3))
  )
}
