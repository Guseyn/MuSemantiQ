'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 *
 * Changed for MSQ, so keep it when porting again: a line through the system
 * that runs past it is a stem, not a bar line (`runsPastSystem`).
 */

import argmax from '#msq/omr/common/argmax.js'
import cmpTuple from '#msq/omr/common/cmpTuple.js'
import columnMeans from '#msq/omr/frontEnd/columnMeans.js'
import EMPTY_BAR_MAX_SP from '#msq/omr/frontEnd/constants/emptyBarMaxSp.js'
import inkRun from '#msq/omr/frontEnd/inkRun.js'
import runsPastSystem from '#msq/omr/frontEnd/runsPastSystem.js'
import maxBy from '#msq/omr/common/maxBy.js'
import MEASURE_MIN_W from '#msq/omr/frontEnd/constants/measureMinW.js'
import syntheticBar from '#msq/omr/frontEnd/syntheticBar.js'
import upperMedian from '#msq/omr/common/upperMedian.js'

export default function segment (syms, staves, sy, mask, forced) {
  const S = sy.staves.map((k) => staves[k])
  const n = S.length
  const sp = S.reduce((s, st) => s + st.sp, 0) / n
  const left = Math.min(...S.map((st) => st.x0))
  const right = Math.max(...S.map((st) => st.x1))
  let cand = []
  S.forEach((st, j) => {
    for (const i of st.bars) {
      const b = syms[i]
      if (b.p >= 0.6 && !b.synthetic) {
        cand.push([ b.box[0], j, 'edge', b.p ], [ b.box[2], j, 'edge', b.p ])
      }
    }
    for (const b of syms) {
      if (
        b.fam === 'barLine' &&
        b.p >= 0.3 &&
        st.y0 - sp <= b.cy &&
        b.cy <= st.y1 + sp
      ) {
        cand.push([ b.cx, j, 'line', b.p ])
      }
    }
  })
  if (n >= 2) {
    const xa = Math.trunc(left + 2 * sp)
    const xb = Math.trunc(right - 1.5 * sp)
    if (xb > xa) {
      const rowsMeans = S.map((st) =>
        columnMeans(mask, Math.trunc(st.y0) + 1, Math.trunc(st.y1), xa, xb)
      )
      if (n === 2) {
        rowsMeans.push(
          columnMeans(
            mask,
            Math.trunc(S[0].y1) + 1,
            Math.trunc(S[1].y0),
            xa,
            xb
          )
        )
      }
      const len = xb - xa
      let run = null
      for (let x = 0; x < len; x++) {
        let cover = Number.POSITIVE_INFINITY
        for (const r of rowsMeans) {
          cover =
            Number.isNaN(r[x]) || Number.isNaN(cover)
              ? Number.NaN
              : Math.min(cover, r[x])
        }
        const v = cover >= 0.97
        if (v && run === null) {
          run = x
        }
        if ((!v || x === len - 1) && run !== null) {
          cand.push([ xa + (run + x - 1) / 2, -1, 'ink', 1.0 ])
          run = null
        }
      }
    }
  }
  cand = cand
    .filter((c) => left + 2 * sp < c[0] && c[0] < right - 1.5 * sp)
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
  let cuts = []
  for (const cl of clusters) {
    const lines = cl.filter((c) => c[2] === 'line')
    const pool = lines.length ? lines : cl
    const x = upperMedian(pool.map((c) => c[0]))
    const span = pool.map((c) => c[0])
    const from = Math.trunc(Math.min(...span) - 0.5 * sp)
    const to = Math.trunc(Math.max(...span) + 0.5 * sp)
    const ink = S.map((st) => {
      let best = Number.NEGATIVE_INFINITY
      for (let xx = from; xx <= to; xx += 2) {
        best = Math.max(best, inkRun(mask, xx, st.y0 + 1, st.y1 - 1, 2))
      }
      return best >= 0.9
    })
    const withLine = new Set(lines.map((c) => c[1]))
    const firm = lines.length ? Math.max(...lines.map((c) => c[3])) : 0
    let ok
    if (n >= 2) {
      const inkCount = ink.filter(Boolean).length
      ok =
        (withLine.size >= Math.max(1, n / 2) && inkCount >= 0.75 * n) ||
        withLine.size >= 0.75 * n ||
        cl.some((c) => c[2] === 'ink')
    } else {
      const edges = cl.filter((c) => c[2] === 'edge')
      ok = (ink[0] && (firm >= 0.5 || edges.length >= 2)) || firm >= 0.85
    }
    // MSQ: a stem of a beamed group across the staves is not a bar line
    if (ok && n >= 2 && mask && runsPastSystem(mask, S, from, to, sp)) {
      ok = false
    }
    if (ok) {
      cuts.push(x)
    }
  }
  cuts = [ ...cuts, ...(forced?.[sy.staves[0]] ?? []) ].sort((a, b) => a - b)
  const xs = [ left, ...cuts, right ]
  while (xs.length > 2) {
    const w = []
    for (let j = 1; j < xs.length; j++) {
      w.push(xs[j] - xs[j - 1])
    }
    const k = argmax(w.length, (j) => -w[j])
    if (w[k] >= MEASURE_MIN_W * sp) {
      break
    }
    xs.splice(k === 0 ? k + 1 : k, 1)
  }
  const music = syms.filter(
    (m) =>
      [ 'note', 'rest', 'mRest', 'multiRest', 'mRpt', 'multiRpt' ].includes(
        m.fam
      ) &&
      m.p >= 0.4 &&
      S[0].y0 - 4 * sp <= m.cy &&
      m.cy <= S[S.length - 1].y1 + 4 * sp
  )
  const empty = (a, b) => !music.some((m) => a <= m.cx && m.cx <= b)
  while (xs.length > 2 && empty(xs[xs.length - 2], xs[xs.length - 1])) {
    xs.splice(xs.length - 2, 1)
  }
  while (xs.length > 2 && empty(xs[0], xs[1])) {
    xs.splice(1, 1)
  }
  let k = 1
  while (k < xs.length - 2) {
    const [ a, b ] = [ xs[k], xs[k + 1] ]
    if (b - a < EMPTY_BAR_MAX_SP * sp && empty(a, b)) {
      xs.splice(k, 2, (a + b) / 2)
    } else {
      k++
    }
  }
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
        const o = maxBy(match, (m) => m.p)
        o.box = [ a, o.box[1], b, o.box[3] ]
        fresh.push(o.i)
      } else {
        const t = syntheticBar(syms.length, [ a, st.y0, b, st.y1 ])
        syms.push(t)
        fresh.push(t.i)
      }
    }
    st.bars = fresh
    st.x0 = left
    st.x1 = right
  }
}
