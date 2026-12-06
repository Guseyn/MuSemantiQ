'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's ink.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import FRAME_MARGIN from '#msq/omr/frontEnd/constants/frameMargin.js'
import FRAME_MAX from '#msq/omr/frontEnd/constants/frameMax.js'
import FRAME_PAPER from '#msq/omr/frontEnd/constants/framePaper.js'
import FRAME_SLIVER from '#msq/omr/frontEnd/constants/frameSliver.js'
import median from '#msq/omr/common/median.js'
import pyRound from '#msq/omr/common/pyRound.js'

export default function sheetEdges (paper) {
  const n = paper.length
  const middle = Array.from(
    paper.slice(Math.floor(n / 4), Math.floor((3 * n) / 4))
  )
  const edge = FRAME_PAPER * median(middle)
  const sliver = Math.max(2, Math.trunc(FRAME_SLIVER * n))
  const margin = Math.max(2, pyRound(FRAME_MARGIN * n))
  const inward = (line) => {
    let k = 0
    while (k < sliver && k < n && line[k] >= edge) {
      k++
    }
    if (k === n || line[k] >= edge) {
      return 0
    }
    while (k < n && line[k] < edge) {
      k++
    }
    return k <= FRAME_MAX * n ? k + margin : 0
  }
  const a = inward(paper)
  const b = n - inward([ ...paper ].reverse())
  return b > a ? [ a, b ] : [ 0, n ]
}
