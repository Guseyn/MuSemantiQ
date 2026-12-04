'use strict'

/**
 * Python's max(items, key=...) (first maximum wins).
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's py.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function maxBy (items, key) {
  let best
  let bestValue = Number.NEGATIVE_INFINITY
  let first = true
  for (const item of items) {
    const v = key(item)
    if (first || v > bestValue) {
      best = item
      bestValue = v
      first = false
    }
  }
  return best
}
