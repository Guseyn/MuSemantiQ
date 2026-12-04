'use strict'

/**
 * Undo PNG's per-row filters, in place, for one image (or one interlace pass):
 * `rowCount` rows of `stride` bytes, each after a filter-type byte, at `offset`
 * in `bytes`. `bytesPerPixel` is at least 1. Returns the offset after the rows.
 */
export default function unfilterPngScanlines (bytes, offset, rowCount, stride, bytesPerPixel) {
  let previous = -1
  for (let row = 0; row < rowCount; row++) {
    const filter = bytes[offset]
    const start = offset + 1
    if (start + stride > bytes.length) {
      throw new Error('The PNG image data is cut short')
    }
    for (let index = 0; index < stride; index++) {
      const left = index >= bytesPerPixel ? bytes[start + index - bytesPerPixel] : 0
      const up = previous >= 0 ? bytes[previous + index] : 0
      const upLeft = previous >= 0 && index >= bytesPerPixel ? bytes[previous + index - bytesPerPixel] : 0
      let predicted
      if (filter === 0) {
        predicted = 0
      } else if (filter === 1) {
        predicted = left
      } else if (filter === 2) {
        predicted = up
      } else if (filter === 3) {
        predicted = (left + up) >> 1
      } else if (filter === 4) {
        const estimate = left + up - upLeft
        const toLeft = Math.abs(estimate - left)
        const toUp = Math.abs(estimate - up)
        const toUpLeft = Math.abs(estimate - upLeft)
        predicted = toLeft <= toUp && toLeft <= toUpLeft ? left : (toUp <= toUpLeft ? up : upLeft)
      } else {
        throw new Error(`The PNG image data is damaged: unknown row filter ${filter}`)
      }
      bytes[start + index] = (bytes[start + index] + predicted) & 0xff
    }
    previous = start
    offset = start + stride
  }
  return offset
}
