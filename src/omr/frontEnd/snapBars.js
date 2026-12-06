'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import minBy from '#msq/omr/common/minBy.js'

export default function snapBars (syms, staves) {
  const lines = syms.filter((s) => s.fam === 'barLine' && s.p >= 0.4)
  for (const st of staves) {
    for (let j = 1; j < st.bars.length; j++) {
      const A = syms[st.bars[j - 1]]
      const B = syms[st.bars[j]]
      const lo = Math.min(A.box[2], B.box[0]) - 4 * st.sp
      const hi = Math.max(A.box[2], B.box[0]) + 4 * st.sp
      const mid = (A.box[2] + B.box[0]) / 2
      const near = lines.filter(
        (s) =>
          lo <= s.cx &&
          s.cx <= hi &&
          st.y0 - st.sp <= s.cy &&
          s.cy <= st.y1 + st.sp
      )
      let x
      if (near.length) {
        x = minBy(near, (s) => Math.abs(s.cx - mid)).cx
      } else if (A.box[2] > B.box[0]) {
        x = mid
      } else {
        continue
      }
      if (A.box[0] < x && x < B.box[2]) {
        A.box = [ A.box[0], A.box[1], x, A.box[3] ]
        B.box = [ x, B.box[1], B.box[2], B.box[3] ]
      }
    }
    const keep = []
    st.bars.forEach((i, k) => {
      const s = syms[i]
      if (
        s.synthetic &&
        s.box[2] - s.box[0] < 1.5 * st.sp &&
        k + 1 < st.bars.length
      ) {
        const n = syms[st.bars[k + 1]]
        n.box = [ s.box[0], n.box[1], n.box[2], n.box[3] ]
        return
      }
      keep.push(i)
    })
    st.bars = keep
  }
}
