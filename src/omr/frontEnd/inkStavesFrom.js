'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import argmax from '#msq/omr/common/argmax.js'
import findStaves from '#msq/omr/frontEnd/findStaves.js'
import makeStaffFromBoxes from '#msq/omr/frontEnd/makeStaffFromBoxes.js'
import MEASURE_LOW_P from '#msq/omr/frontEnd/constants/measureLowP.js'
import MEASURE_MIN_P from '#msq/omr/frontEnd/constants/measureMinP.js'
import MEASURE_MIN_W from '#msq/omr/frontEnd/constants/measureMinW.js'
import rows from '#msq/omr/frontEnd/rows.js'

export default function inkStavesFrom (page, syms) {
  const m = findStaves(page.data, page.width, page.height)
  if (!m.staves.length || m.spacing <= 0) {
    return null
  }
  const hs = syms
    .filter((s) => s.fam === 'measure' && s.p >= 0.5)
    .map((s) => s.box[3] - s.box[1])
    .sort((a, b) => a - b)
  const boxSp = hs.length ? hs[hs.length >> 1] / 4 : null
  const found = m.staves.filter(
    (st) =>
      boxSp === null ||
      (0.6 * boxSp <= st.spacing && st.spacing <= 1.6 * boxSp)
  )
  if (!found.length) {
    return null
  }
  if (
    hs.length &&
    found.length <
      0.8 *
        rows(syms.filter((s) => s.fam === 'measure' && s.p >= MEASURE_MIN_P))
          .length
  ) {
    return null
  }
  let staves = found.map((st) =>
    makeStaffFromBoxes({
      bars: [],
      sp: Math.max(1, st.spacing),
      y0: st.top,
      y1: st.bottom,
      x0: st.x0,
      x1: st.x1,
    })
  )
  const claimed = new Set()
  for (const s of syms) {
    if (s.fam !== 'measure' || s.p < MEASURE_LOW_P) {
      continue
    }
    const h = s.box[3] - s.box[1]
    const ov = staves.map(
      (st) => Math.min(s.box[3], st.y1) - Math.max(s.box[1], st.y0)
    )
    const k = argmax(staves.length, (j) => ov[j])
    if (ov[k] >= 0.5 * Math.min(h, staves[k].y1 - staves[k].y0)) {
      staves[k].bars.push(s.i)
      claimed.add(s.i)
    }
  }
  const rest = syms.filter(
    (s) =>
      s.fam === 'measure' &&
      s.p >= 0.5 &&
      !claimed.has(s.i) &&
      s.box[2] - s.box[0] >= (MEASURE_MIN_W * (s.box[3] - s.box[1])) / 4
  )
  for (const st of rows(rest)) {
    if (!staves.some((o) => Math.abs(st.mid - o.mid) < 6 * o.sp)) {
      staves.push(st)
    }
  }
  const notes = syms.filter(
    (s) => (s.fam === 'note' || s.fam === 'rest') && s.p >= 0.5
  )
  staves = staves.filter(
    (st) =>
      st.bars.length ||
      notes.filter(
        (n) =>
          st.y0 - st.sp <= n.cy &&
          n.cy <= st.y1 + st.sp &&
          st.x0 <= n.cx &&
          n.cx <= st.x1
      ).length >= 2
  )
  if (!staves.length) {
    return null
  }
  for (const st of staves) {
    st.bars.sort((a, b) => syms[a].cx - syms[b].cx)
  }
  return staves.sort((a, b) => a.mid - b.mid)
}
