'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import ALIGN_FRAC from '#msq/omr/frontEnd/constants/alignFrac.js'
import ALIGN_TOL_SP from '#msq/omr/frontEnd/constants/alignTolSp.js'
import minBy from '#msq/omr/common/minBy.js'
import upperMedian from '#msq/omr/common/upperMedian.js'

export default function aligned (syms, a, b) {
  const sp = (a.sp + b.sp) / 2
  const lo = Math.max(a.x0, b.x0) - sp
  const hi = Math.min(a.x1, b.x1) + sp
  const edges = (st) =>
    st.bars
      .slice(0, -1)
      .filter(
        (k) =>
          !syms[k].synthetic && lo <= syms[k].box[2] && syms[k].box[2] <= hi
      )
      .map((k) => syms[k].box[2])
  const ea = edges(a)
  const eb = edges(b)
  if (!ea.length || !eb.length) {
    return false
  }
  const tol = ALIGN_TOL_SP * sp
  let diffs = ea.map((x) => minBy(eb, (y) => Math.abs(x - y)) - x)
  diffs = diffs.filter((d) => Math.abs(d) <= tol)
  const hit2 = eb.filter((y) => ea.some((x) => Math.abs(x - y) <= tol)).length
  if (diffs.length < ALIGN_FRAC * ea.length || hit2 < ALIGN_FRAC * eb.length) {
    return false
  }
  if (diffs.length === 1) {
    return Math.abs(diffs[0]) <= 0.5 * sp
  }
  const med = upperMedian(diffs)
  return Math.max(...diffs.map((d) => Math.abs(d - med))) <= 0.6 * sp
}
