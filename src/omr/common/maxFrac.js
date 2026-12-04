'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's py.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function maxFrac (a, b) {
  return a.ge(b) ? a : b
}
