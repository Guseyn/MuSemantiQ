'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's read.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function softmax (z) {
  let max = Number.NEGATIVE_INFINITY
  for (const v of z) {
    max = Math.max(max, v)
  }
  const e = z.map((v) => Math.exp(v - max))
  const s = e.reduce((a, b) => a + b, 0)
  return e.map((v) => v / s)
}
