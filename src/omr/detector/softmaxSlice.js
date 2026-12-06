'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's detect.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function softmaxSlice (logits, offset, n) {
  let max = Number.NEGATIVE_INFINITY
  for (let j = 0; j < n; j++) {
    max = Math.max(max, logits[offset + j])
  }
  const p = new Float64Array(n)
  let sum = 0
  for (let j = 0; j < n; j++) {
    p[j] = Math.fround(Math.exp(logits[offset + j] - max))
    sum += p[j]
  }
  for (let j = 0; j < n; j++) {
    p[j] = Math.fround(p[j] / sum)
  }
  return p
}
