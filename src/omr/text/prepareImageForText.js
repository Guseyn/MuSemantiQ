'use strict'

/**
 * The page as tesseract should see it: the music erased and the page
 * enlarged.
 *
 *   - Erased: every stave band, and the box of every symbol the detector found,
 *     painted white, so tesseract doesn't read a note as a letter or merge a
 *     word into the brace beside it. Symbols that cover a large area (a whole
 *     measure, a beam, a slur, a brace or bracket) are not erased: their boxes
 *     can hold words. Nor is a rest of several measures: its box holds its
 *     number, and the rest itself is in the stave band, erased anyway.
 *   - Enlarged: tesseract reads words best when they are about 30 px tall, and
 *     words in a score are about a staff space tall. A page whose staff space
 *     is under 30 px is enlarged by a whole factor (at most 6) with bilinear
 *     interpolation, so a phone photo of 600 px still has readable words.
 *
 * `layout` is the evidence model's: `staves` (x0, x1, y0, y1), `syms` (box,
 * cls) and `sp`, the staff space. Returns `{ data, width, height, scale }`.
 */

const NOT_ERASED = new Set([ 'measure', 'multiRest', 'beam', 'curve', 'grpSym_brace', 'grpSym_bracket', 'grpSym_line', 'hairpin_cres', 'hairpin_dim', 'hairpin_x' ])
const WORD_HEIGHT = 30

export default function prepareImageForText (image, layout) {
  const { width, height } = image
  const gray = Uint8Array.from(image.data)
  const white = (x0, y0, x1, y1) => {
    const left = Math.max(0, Math.floor(x0))
    const right = Math.min(width, Math.ceil(x1))
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(height, Math.ceil(y1)); y++) {
      if (right > left) {
        gray.fill(255, y * width + left, y * width + right)
      }
    }
  }
  const sp = layout.sp || 10
  for (const stave of layout.staves) {
    white(stave.x0 - sp, stave.y0 - sp * 0.3, stave.x1 + sp, stave.y1 + sp * 0.3)
  }
  for (const symbol of layout.syms) {
    if (!NOT_ERASED.has(symbol.cls)) {
      white(symbol.box[0] - 2, symbol.box[1] - 2, symbol.box[2] + 2, symbol.box[3] + 2)
    }
  }
  const scale = Math.min(6, Math.max(1, Math.round(WORD_HEIGHT / sp)))
  if (scale === 1) {
    return { data: gray, width, height, scale }
  }
  const bigWidth = width * scale
  const bigHeight = height * scale
  const data = new Uint8Array(bigWidth * bigHeight)
  for (let y = 0; y < bigHeight; y++) {
    const fy = (y + 0.5) / scale - 0.5
    const y0 = Math.min(height - 1, Math.max(0, Math.floor(fy)))
    const y1 = Math.min(height - 1, y0 + 1)
    const ty = Math.min(1, Math.max(0, fy - y0))
    for (let x = 0; x < bigWidth; x++) {
      const fx = (x + 0.5) / scale - 0.5
      const x0 = Math.min(width - 1, Math.max(0, Math.floor(fx)))
      const x1 = Math.min(width - 1, x0 + 1)
      const tx = Math.min(1, Math.max(0, fx - x0))
      const top = gray[y0 * width + x0] * (1 - tx) + gray[y0 * width + x1] * tx
      const bottom = gray[y1 * width + x0] * (1 - tx) + gray[y1 * width + x1] * tx
      data[y * bigWidth + x] = top * (1 - ty) + bottom * ty
    }
  }
  return { data, width: bigWidth, height: bigHeight, scale }
}
