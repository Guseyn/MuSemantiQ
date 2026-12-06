'use strict'

/**
 * Python's min(items, key=...) (first minimum wins).
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's py.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function minBy (items, key) {
  let best
  let bestValue = Number.POSITIVE_INFINITY
  let first = true
  for (const item of items) {
    const v = key(item)
    if (first || v < bestValue) {
      best = item
      bestValue = v
      first = false
    }
  }
  return best
}
