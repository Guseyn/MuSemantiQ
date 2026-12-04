'use strict'

/**
 * Links between consecutive staves, pair by pair unless a uniform split is nearly as likely.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's links.js (decode there),
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import UNIFORM_MARGIN from '#msq/omr/frontEnd/constants/uniformMargin.js'

export default function decodeLinks (ps) {
  const free = ps.map((p) => p >= 0.5)
  const n = ps.length + 1
  const lp = (links) =>
    ps.reduce(
      (s, p, i) => s + Math.log(Math.max(1e-9, links[i] ? p : 1 - p)),
      0
    )
  let best = free
  const bl = lp(free)
  for (let K = 1; K <= n; K++) {
    if (n % K) {
      continue
    }
    const links = Array.from({ length: n - 1 }, (_, k) => (k + 1) % K !== 0)
    const v = lp(links)
    if (v >= bl - UNIFORM_MARGIN && (best === free || v > lp(best))) {
      best = v >= lp(free) - UNIFORM_MARGIN ? links : best
    }
  }
  return best
}
