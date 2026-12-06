'use strict'

/**
 * sorted(values)[len // 2] — the upper median the Python code uses.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's py.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function upperMedian (values) {
  const s = [ ...values ].sort((a, b) => a - b)
  return s[s.length >> 1]
}
