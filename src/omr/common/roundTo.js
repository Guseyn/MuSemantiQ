'use strict'

/**
 * Python's round(x, ndigits) on a float, close enough for display values.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's py.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function roundTo (x, digits) {
  return Number(x.toFixed(digits))
}
