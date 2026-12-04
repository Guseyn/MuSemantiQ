'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import assign from '#msq/omr/frontEnd/assign.js'
import band from '#msq/omr/frontEnd/band.js'
import syntheticBar from '#msq/omr/frontEnd/syntheticBar.js'

export default function fillGaps (syms, staves) {
  assign(syms, staves)
  staves.forEach((st, k) => {
    const boxes = st.bars.map((i) => syms[i].box)
    const loose = syms.filter(
      (s) =>
        s.staff === k &&
        (s.fam === 'note' || s.fam === 'rest') &&
        s.p >= 0.25 &&
        !boxes.some(
          (b) => b[0] - 0.5 * st.sp <= s.cx && s.cx <= b[2] + 0.5 * st.sp
        )
    )
    if (!loose.length) {
      return
    }
    const spans = []
    const edges = [ [ Number.NEGATIVE_INFINITY, boxes[0][0] ] ]
    for (let j = 1; j < boxes.length; j++) {
      edges.push([ boxes[j - 1][2], boxes[j][0] ])
    }
    edges.push([ boxes[boxes.length - 1][2], Number.POSITIVE_INFINITY ])
    for (let [ x0, x1 ] of edges) {
      const inside = loose.filter((s) => x0 <= s.cx && s.cx <= x1)
      if (!inside.length) {
        continue
      }
      if (x0 === Number.NEGATIVE_INFINITY) {
        x0 = Math.min(...inside.map((s) => s.box[0])) - 1.5 * st.sp
      }
      if (x1 === Number.POSITIVE_INFINITY) {
        x1 = Math.max(...inside.map((s) => s.box[2])) + 1.5 * st.sp
      }
      const cuts = syms
        .filter(
          (s) =>
            s.staff === k &&
            s.fam === 'barLine' &&
            s.p >= 0.5 &&
            x0 + st.sp < s.cx &&
            s.cx < x1 - st.sp
        )
        .map((s) => s.cx)
        .sort((a, b) => a - b)
      if (x1 - x0 < 1.5 * st.sp) {
        continue
      }
      const xs = [ x0, ...cuts, x1 ]
      for (let j = 1; j < xs.length; j++) {
        const [ a, b ] = [ xs[j - 1], xs[j] ]
        if (inside.some((s) => a <= s.cx && s.cx <= b)) {
          spans.push([ a, b ])
        }
      }
    }
    const added = []
    for (const [ x0, x1 ] of spans) {
      const [ , y0, y1 ] = band(syms, st, (x0 + x1) / 2)
      const s = syntheticBar(syms.length, [ x0, y0, x1, y1 ])
      syms.push(s)
      added.push(s.i)
    }
    if (added.length) {
      st.bars = [ ...st.bars, ...added ].sort((a, b) => syms[a].cx - syms[b].cx)
      st.x0 = Math.min(st.x0, syms[st.bars[0]].box[0])
      st.x1 = Math.max(st.x1, syms[st.bars[st.bars.length - 1]].box[2])
    }
  })
  for (const s of syms) {
    s.staff = -1
    s.bar = -1
  }
}
