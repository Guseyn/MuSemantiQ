'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import inkRun from '#msq/omr/frontEnd/inkRun.js'
import leftSpan from '#msq/omr/frontEnd/leftSpan.js'

export default function openingLine (mask, a, b, pageLeft) {
  const [ , hi ] = leftSpan(a, b, pageLeft)
  const [ , hi2 ] = leftSpan(a, b, pageLeft, true)
  let best = 0
  for (let x = hi + 1; x <= hi2; x += 2) {
    best = Math.max(best, inkRun(mask, x, a.y1 + 1, b.y0 - 1))
  }
  return best
}
