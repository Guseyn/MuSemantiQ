'use strict'

/**
 * ------------------------------------------------------------------ ink path
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function staffSymbolsScore (staves, syms) {
  const held = syms.filter(
    (s) =>
      (s.fam === 'measure' || s.fam === 'note' || s.fam === 'rest') &&
      s.p >= 0.5
  )
  return held.filter((b) =>
    staves.some(
      (st) =>
        st.y0 - 0.5 * st.sp <= b.cy &&
        b.cy <= st.y1 + 0.5 * st.sp &&
        st.x0 - st.sp <= b.cx &&
        b.cx <= st.x1 + st.sp
    )
  ).length
}
