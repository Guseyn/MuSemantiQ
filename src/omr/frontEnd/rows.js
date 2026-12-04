'use strict'

/**
 * ------------------------------------------------------------------ staves (box path)
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import makeStaffFromBoxes from '#msq/omr/frontEnd/makeStaffFromBoxes.js'
import upperMedian from '#msq/omr/common/upperMedian.js'

export default function rows (bars) {
  if (!bars.length) {
    return []
  }
  const parent = bars.map((_, i) => i)
  const find = (x) => {
    let a = x
    while (parent[a] !== a) {
      parent[a] = parent[parent[a]]
      a = parent[a]
    }
    return a
  }
  for (let a = 0; a < bars.length; a++) {
    const A = bars[a].box
    for (let b = a + 1; b < bars.length; b++) {
      const B = bars[b].box
      const ov = Math.min(A[3], B[3]) - Math.max(A[1], B[1])
      if (ov < 0.5 * Math.min(A[3] - A[1], B[3] - B[1])) {
        continue
      }
      const xov = Math.min(A[2], B[2]) - Math.max(A[0], B[0])
      if (xov < 0.5 * Math.min(A[2] - A[0], B[2] - B[0])) {
        parent[find(a)] = find(b)
      }
    }
  }
  const groups = new Map()
  bars.forEach((s, a) => {
    const r = find(a)
    if (!groups.has(r)) {
      groups.set(r, [])
    }
    groups.get(r).push(s)
  })
  const staves = []
  for (const members of groups.values()) {
    members.sort((a, b) => a.cx - b.cx)
    const kept = []
    for (const s of members) {
      if (kept.length) {
        const q = kept[kept.length - 1]
        const ov = Math.min(q.box[2], s.box[2]) - Math.max(q.box[0], s.box[0])
        if (ov > 0.5 * Math.min(q.box[2] - q.box[0], s.box[2] - s.box[0])) {
          if (s.p > q.p) {
            kept[kept.length - 1] = s
          }
          continue
        }
      }
      kept.push(s)
    }
    const y0 = upperMedian(kept.map((s) => s.box[1]))
    const y1 = upperMedian(kept.map((s) => s.box[3]))
    staves.push(
      makeStaffFromBoxes({
        bars: kept.map((s) => s.i),
        sp: Math.max(1, (y1 - y0) / 4),
        y0,
        y1,
        x0: kept[0].box[0],
        x1: kept[kept.length - 1].box[2],
      })
    )
  }
  return staves.sort((a, b) => a.mid - b.mid)
}
