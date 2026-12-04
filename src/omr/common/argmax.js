'use strict'

/**
 * Index of the maximum (first on ties), like Python's max(range, key=...).
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's py.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function argmax (n, key) {
  let best = -1
  let bestValue = Number.NEGATIVE_INFINITY
  for (let i = 0; i < n; i++) {
    const v = key(i)
    if (best < 0 || v > bestValue) {
      best = i
      bestValue = v
    }
  }
  return best
}
