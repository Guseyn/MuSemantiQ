'use strict'

/**
 * The bar box of (staff, bar).
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function barBox (L, staff, bar) {
  return L.syms[L.staves[staff].bars[bar]].box
}
