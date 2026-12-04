'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import leftSpan from '#msq/omr/frontEnd/leftSpan.js'
import PALE from '#msq/omr/frontEnd/constants/pale.js'
import pyRound from '#msq/omr/common/pyRound.js'

export default function paleLine (levels, paper, darkLevel, a, b, pageLeft) {
  const { data, width: W, height: H } = levels
  const ya = Math.max(0, pyRound(a.y1 + 1))
  const yb = Math.min(H, pyRound(b.y0 - 1))
  if (yb - ya < 2) {
    return 0
  }
  const [ lo, hi ] = leftSpan(a, b, pageLeft, true)
  const thr = paper - PALE * Math.max(1, paper - darkLevel)
  const isPale = (y, x) => data[y * W + x] < thr
  const runOver = (x0, x1) => {
    // share of rows with a pale pixel in columns x0..x1-1
    let hits = 0
    for (let y = ya; y < yb; y++) {
      for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) {
        if (isPale(y, x)) {
          hits++
          break
        }
      }
    }
    return hits / (yb - ya)
  }
  const away = Math.max(3, pyRound((a.sp + b.sp) / 2))
  let best = 0
  for (let x = Math.max(away + 1, lo); x <= Math.min(W - away - 1, hi); x++) {
    const run = runOver(x - 1, x + 2)
    if (
      run > best &&
      [ x - away, x + away ].every((c) => runOver(c - 1, c + 1) < 0.5)
    ) {
      best = run
    }
  }
  return best
}
