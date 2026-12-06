'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import ASSIGN_MAX_SP from '#msq/omr/frontEnd/constants/assignMaxSp.js'
import band from '#msq/omr/frontEnd/band.js'

export default function assign (syms, staves, only = null) {
  const left = staves.length ? Math.min(...staves.map((st) => st.x0)) : 0
  const right = staves.length ? Math.max(...staves.map((st) => st.x1)) : 0
  staves.forEach((st, k) => {
    st.bars.forEach((i, j) => {
      syms[i].staff = k
      syms[i].bar = j
    })
  })
  for (const s of only ?? syms) {
    if (s.staff >= 0 || s.fam === 'measure') {
      continue
    }
    const x = s.cls === 'barLine_repeat_start' ? s.box[2] : s.cx
    let best = -1
    let bc = Number.POSITIVE_INFINITY
    let bbar = -1
    let pos = null
    const raw = s.attrs.staff_position
    if (
      (s.fam === 'note' || s.fam === 'rest') &&
      raw !== undefined &&
      raw !== null &&
      raw !== '<na>'
    ) {
      pos = /^[+-]?\d+$/.test(String(raw).trim())
        ? Number.parseInt(raw, 10)
        : null
      if (
        pos !== null &&
        (Math.abs(pos) >= 20 || Number(s.attrP.staff_position ?? 1) < 0.5)
      ) {
        pos = null
      }
    }
    staves.forEach((st, k) => {
      if (!(left - 4 * st.sp <= x && x <= right + 4 * st.sp)) {
        return
      }
      const [ j, y0, y1, sp ] = band(syms, st, x)
      let d = Math.max(0, y0 - s.cy, s.cy - y1) / sp
      if (pos !== null && s.fam === 'note') {
        const implied = ((y0 + y1) / 2 - s.cy) / (sp / 2)
        d =
          d > 0
            ? Math.min(d + 1, Math.abs(implied - pos) / 2)
            : Math.abs(implied - pos) / 2
      }
      if (d < bc) {
        best = k
        bc = d
        bbar = j
      }
    })
    if (best >= 0 && bc <= ASSIGN_MAX_SP) {
      s.staff = best
      s.bar = bbar
    }
  }
}
