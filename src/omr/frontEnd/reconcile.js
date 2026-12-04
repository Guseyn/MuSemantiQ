'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import syntheticBar from '#msq/omr/frontEnd/syntheticBar.js'

export default function reconcile (syms, staves, sy, ref) {
  const rb = staves[ref].bars.map((i) => syms[i].box)
  for (const k of sy.staves) {
    const st = staves[k]
    if (k === ref || !st.bars.some((i) => syms[i].synthetic)) {
      continue
    }
    const fresh = []
    for (const i of st.bars) {
      const s = syms[i]
      if (!s.synthetic) {
        fresh.push(i)
        continue
      }
      const [ x0, y0, x1, y1 ] = s.box
      const cuts = [
        x0,
        ...rb
          .filter((r) => x0 + st.sp < r[2] && r[2] < x1 - st.sp)
          .map((r) => r[2]),
        x1,
      ]
      let first = true
      for (let j = 1; j < cuts.length; j++) {
        const [ a, b ] = [ cuts[j - 1], cuts[j] ]
        if (first) {
          s.box = [ a, y0, b, y1 ]
          fresh.push(i)
          first = false
        } else {
          const t = syntheticBar(syms.length, [ a, y0, b, y1 ])
          syms.push(t)
          fresh.push(t.i)
        }
      }
    }
    st.bars = fresh.sort((a, b) => syms[a].cx - syms[b].cx)
  }
  for (const k of sy.staves) {
    const st = staves[k]
    if (k === ref) {
      continue
    }
    const keep = []
    for (const i of st.bars) {
      const s = syms[i]
      if (
        keep.length &&
        (s.synthetic || syms[keep[keep.length - 1]].synthetic)
      ) {
        const prev = syms[keep[keep.length - 1]]
        const midPrev = (prev.box[0] + prev.box[2]) / 2
        const mid = (s.box[0] + s.box[2]) / 2
        const same = rb.some(
          (r) =>
            r[0] <= midPrev && midPrev <= r[2] && r[0] <= mid && mid <= r[2]
        )
        if (same) {
          const a = !prev.synthetic || s.synthetic ? prev : s
          a.box = [
            Math.min(prev.box[0], s.box[0]),
            a.box[1],
            Math.max(prev.box[2], s.box[2]),
            a.box[3],
          ]
          keep[keep.length - 1] = a.i
          continue
        }
      }
      keep.push(i)
    }
    st.bars = keep
  }
}
