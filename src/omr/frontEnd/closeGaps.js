'use strict'

/**
 * Horizontal gaps shorter than k filled (a 1-D closing along each row).
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's staves.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function closeGaps (ink, width, height, k) {
  if (k <= 0) {
    return ink
  }
  const out = new Uint8Array(ink.length)
  for (let y = 0; y < height; y++) {
    const row = y * width
    for (let x = 0; x < width; x++) {
      if (ink[row + x]) {
        out[row + x] = 1
        continue
      }
      let left = false
      let right = false
      for (let s = 1; s <= k; s++) {
        if (x - s >= 0 && ink[row + x - s]) {
          left = true
        }
        if (x + s < width && ink[row + x + s]) {
          right = true
        }
      }
      out[row + x] = left && right ? 1 : 0
    }
  }
  return out
}
