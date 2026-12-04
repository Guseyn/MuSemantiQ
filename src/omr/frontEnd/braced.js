'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import GRP_MIN_P from '#msq/omr/frontEnd/constants/grpMinP.js'

export default function braced (syms, a, b) {
  for (const s of syms) {
    if (s.fam !== 'grpSym' || s.p < GRP_MIN_P) {
      continue
    }
    const [ x0, y0, x1, y1 ] = s.box
    if (
      y0 <= a.mid + a.sp &&
      y1 >= b.mid - b.sp &&
      x1 >= Math.min(a.x0, b.x0) - 6 * a.sp &&
      x0 <= Math.min(a.x0, b.x0) + 3 * a.sp
    ) {
      return true
    }
  }
  return false
}
