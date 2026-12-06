'use strict'

/**
 * [bar index, top, bottom, staff space] of staff st at x.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function band (syms, st, x) {
  let best = 0
  let bd = Number.POSITIVE_INFINITY
  st.bars.forEach((i, j) => {
    const b = syms[i].box
    const d =
      b[0] <= x && x <= b[2]
        ? 0
        : Math.min(Math.abs(x - b[0]), Math.abs(x - b[2]))
    if (d < bd) {
      best = j
      bd = d
    }
  })
  const s = syms[st.bars[best]]
  if (s.synthetic) {
    return [ best, st.y0, st.y1, st.sp ]
  }
  return [ best, s.box[1], s.box[3], Math.max(1, (s.box[3] - s.box[1]) / 4) ]
}
