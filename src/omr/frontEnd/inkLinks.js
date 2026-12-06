'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import INK_LINK from '#msq/omr/frontEnd/constants/inkLink.js'
import inkRun from '#msq/omr/frontEnd/inkRun.js'
import leftSpan from '#msq/omr/frontEnd/leftSpan.js'

export default function inkLinks (mask, syms, a, b, pageLeft) {
  const sp = (a.sp + b.sp) / 2
  const y0 = a.y1 + 1
  const y1 = b.y0 - 1
  const [ lo, hi ] = leftSpan(a, b, pageLeft)
  let left = 0
  for (let x = Math.max(0, lo); x <= hi; x += 2) {
    left = Math.max(left, inkRun(mask, x, y0, y1))
  }
  const lines = syms.filter(
    (s) =>
      s.fam === 'barLine' &&
      s.p >= 0.5 &&
      s.staff < 0 &&
      a.y0 - sp <= s.cy &&
      s.cy <= a.y1 + sp &&
      Math.max(a.x0, b.x0) <= s.cx &&
      s.cx <= Math.min(a.x1, b.x1)
  )
  const bars = lines.length
    ? lines.filter((s) => inkRun(mask, s.cx, y0, y1) >= INK_LINK).length /
      lines.length
    : 0
  return [ left, bars ]
}
