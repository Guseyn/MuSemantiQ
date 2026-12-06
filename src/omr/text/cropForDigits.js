'use strict'

/**
 * A piece of a page, `x0` to `x1` and `y0` to `y1`, to read digits on: in
 * black and white (halfway between its darkest and lightest pixel), with a
 * white border, since tesseract reads a word that touches the edge of its
 * image badly, and gray paper made it miss a lone digit. Null when there is
 * no ink in it: a piece with less contrast than `MIN_CONTRAST`.
 */

const MIN_CONTRAST = 64

export default function cropForDigits (image, x0, y0, x1, y1) {
  let darkest = 255
  let lightest = 0
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const value = image.data[y * image.width + x]
      darkest = Math.min(darkest, value)
      lightest = Math.max(lightest, value)
    }
  }
  if (lightest - darkest < MIN_CONTRAST) {
    return null
  }
  const threshold = (darkest + lightest) / 2
  const margin = 10
  const width = x1 - x0 + 2 * margin
  const height = y1 - y0 + 2 * margin
  const data = new Uint8Array(width * height).fill(255)
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (image.data[y * image.width + x] < threshold) {
        data[(y - y0 + margin) * width + x - x0 + margin] = 0
      }
    }
  }
  return { data, width, height }
}
