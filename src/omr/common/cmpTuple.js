'use strict'

/**
 * Lexicographic comparison of tuples (arrays of numbers / strings / booleans).
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's py.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function cmpTuple (a, b) {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const x = typeof a[i] === 'boolean' ? Number(a[i]) : a[i]
    const y = typeof b[i] === 'boolean' ? Number(b[i]) : b[i]
    if (x < y) {
      return -1
    }
    if (x > y) {
      return 1
    }
  }
  return a.length - b.length
}
