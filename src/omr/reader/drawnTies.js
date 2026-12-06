'use strict'

/**
 * The pairs (tied note, next one of its pitch) whose tie is kept: drawn (a
 * curve beside them: `curveOf` receives it, pair → curve index) or close.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import clsOf from '#msq/omr/reader/clsOf.js'
import cmpTuple from '#msq/omr/common/cmpTuple.js'
import NO_USER_SPANS from '#msq/omr/reader/constants/noUserSpans.js'
import real from '#msq/omr/reader/real.js'
import TIE_FAR from '#msq/omr/reader/constants/tieFar.js'
import TIE_RISE from '#msq/omr/reader/constants/tieRise.js'

export default function drawnTies (rd, pairs, curveOf = new Map()) {
  const L = rd.layout
  const sym = L.syms
  const user = rd.userSpans ?? NO_USER_SPANS
  const curves = sym.filter(
    (s) => s.staff >= 0 && real(rd, s.i) && clsOf(rd, s.i) === 'curve'
  )
  const beside = (c, a, reach = 0.5) => {
    const sp = L.staves[a.staff].sp
    return (
      Math.max(c.box[1] - a.cy, a.cy - c.box[3]) <= TIE_RISE * sp &&
      a.box[0] - reach * sp <= c.box[0] &&
      c.box[0] <= a.box[2] + 1.5 * sp
    )
  }
  const edges = []
  pairs.forEach(([ e, f ], n) => {
    if (f === null || e.si < 0 || f.si < 0) {
      return
    }
    const a = sym[e.si]
    const z = sym[f.si]
    const st = L.staves[a.staff]
    const sp = st.sp
    const across = L.staves[z.staff].system !== st.system
    for (const c of curves) {
      if (c.staff !== a.staff || !beside(c, a)) {
        continue
      }
      if (across && c.box[2] < st.x1 - 3 * sp) {
        continue
      }
      if (
        !across &&
        !(z.box[0] - 1.5 * sp <= c.box[2] && c.box[2] <= z.box[2] + 0.5 * sp)
      ) {
        continue
      }
      edges.push([
        (Math.abs(c.cy - a.cy) + Math.abs(c.box[0] - a.box[2])) / sp,
        n,
        c.i,
      ])
    }
  })
  const kept = new Set()
  const used = new Set()
  // edited by hand: a tie from a note set apart, or drawn by a curve set
  // apart (its best curve), is left out
  const blocked = new Set()
  pairs.forEach(([ e ], n) => {
    if (user.noTie.has(e.si)) {
      blocked.add(n)
    }
  })
  for (const [ , n, c ] of edges.sort(cmpTuple)) {
    if (kept.has(n) || blocked.has(n) || used.has(c)) {
      continue
    }
    if (user.claimed.has(c)) {
      blocked.add(n)
      continue
    }
    kept.add(n)
    used.add(c)
    curveOf.set(n, c)
  }
  pairs.forEach(([ e, f, nxt ], n) => {
    if (kept.has(n) || blocked.has(n) || f === null) {
      return
    }
    if (e.si < 0 || f.si < 0) {
      if (nxt) {
        kept.add(n)
      }
      return
    }
    const a = sym[e.si]
    const z = sym[f.si]
    const sp = L.staves[a.staff].sp
    const far =
      L.staves[z.staff].system !== L.staves[a.staff].system ||
      z.box[0] - a.box[2] > TIE_FAR * sp
    const slur = curves.some(
      (c) => !used.has(c.i) && c.staff === a.staff && beside(c, a, 1.5)
    )
    if (!(far && !nxt) && !slur) {
      kept.add(n)
    }
  })
  return kept
}
