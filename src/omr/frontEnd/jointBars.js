'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import cmpTuple from '#msq/omr/common/cmpTuple.js'
import inkRun from '#msq/omr/frontEnd/inkRun.js'
import syntheticBar from '#msq/omr/frontEnd/syntheticBar.js'
import upperMedian from '#msq/omr/common/upperMedian.js'

export default function jointBars (syms, staves, sy, mask) {
  const S = sy.staves.map((k) => staves[k])
  const sp = S.reduce((s, st) => s + st.sp, 0) / S.length
  const left = Math.min(...S.map((st) => syms[st.bars[0]].box[0]))
  const right = Math.max(
    ...S.map((st) => syms[st.bars[st.bars.length - 1]].box[2])
  )
  let cand = []
  S.forEach((st, j) => {
    for (const i of st.bars.slice(0, -1)) {
      if (!syms[i].synthetic) {
        cand.push([ syms[i].box[2], j ])
      }
    }
    for (const b of syms) {
      if (
        b.fam === 'barLine' &&
        b.p >= 0.4 &&
        st.y0 - sp <= b.cy &&
        b.cy <= st.y1 + sp
      ) {
        cand.push([ b.cx, j ])
      }
    }
  })
  cand = cand
    .filter(([ x ]) => left + 3 * sp < x && x < right - 1.5 * sp)
    .sort(cmpTuple)
  const clusters = []
  for (const c of cand) {
    const last = clusters[clusters.length - 1]
    if (last && c[0] - last[last.length - 1][0] <= sp) {
      last.push(c)
    } else {
      clusters.push([ c ])
    }
  }
  const cuts = []
  for (const cl of clusters) {
    const x = upperMedian(cl.map(([ v ]) => v))
    const seen = new Set(cl.map(([ , j ]) => j))
    let ev = 0
    S.forEach((st, j) => {
      if (seen.has(j) || inkRun(mask, x, st.y0 + 1, st.y1 - 1, 1) >= 0.9) {
        ev++
      }
    })
    if (ev >= Math.max(2, 0.75 * S.length)) {
      cuts.push(x)
    }
  }
  const xs = [ left, ...cuts, right ]
  for (const st of S) {
    const old = st.bars.map((i) => syms[i])
    const fresh = []
    for (let j = 1; j < xs.length; j++) {
      const [ a, b ] = [ xs[j - 1], xs[j] ]
      const match = old.filter(
        (o) =>
          !o.synthetic &&
          Math.abs(o.box[0] - a) < 1.5 * sp &&
          Math.abs(o.box[2] - b) < 1.5 * sp
      )
      if (match.length) {
        const o = match[0]
        o.box = [ a, o.box[1], b, o.box[3] ]
        fresh.push(o.i)
      } else {
        let bandSyms = old.filter((o) => o.box[0] < b && o.box[2] > a)
        if (!bandSyms.length) {
          bandSyms = old
        }
        const t = syntheticBar(syms.length, [
          a,
          upperMedian(bandSyms.map((o) => o.box[1])),
          b,
          upperMedian(bandSyms.map((o) => o.box[3])),
        ])
        syms.push(t)
        fresh.push(t.i)
      }
    }
    st.bars = fresh
    st.x0 = left
    st.x1 = right
  }
}
