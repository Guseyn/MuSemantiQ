'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import MEASURE_LOW_P from '#msq/omr/frontEnd/constants/measureLowP.js'
import MEASURE_MIN_P from '#msq/omr/frontEnd/constants/measureMinP.js'
import rows from '#msq/omr/frontEnd/rows.js'
import wide from '#msq/omr/frontEnd/wide.js'

export default function boxStaves (syms) {
  const staves = rows(
    syms.filter((s) => s.fam === 'measure' && s.p >= MEASURE_MIN_P && wide(s))
  )
  const weak = syms.filter(
    (s) =>
      s.fam === 'measure' &&
      s.p >= MEASURE_LOW_P &&
      s.p < MEASURE_MIN_P &&
      wide(s) &&
      !staves.some((st) => Math.abs(s.cy - st.mid) < 5 * st.sp)
  )
  for (const st of rows(weak)) {
    const held = syms.filter(
      (s) =>
        [ 'note', 'rest', 'clef' ].includes(s.fam) &&
        s.p >= 0.3 &&
        st.x0 <= s.cx &&
        s.cx <= st.x1 &&
        st.y0 - 0.5 * st.sp <= s.cy &&
        s.cy <= st.y1 + 0.5 * st.sp
    ).length
    if (held >= 3) {
      staves.push(st)
    }
  }
  return staves.sort((a, b) => a.mid - b.mid)
}
