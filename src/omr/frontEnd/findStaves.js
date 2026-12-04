'use strict'

/**
 * Staff lines of an 8-bit grey page. Returns { staves, lines, spacing }
 * (spacing: the median staff's, 0 without staves).
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's staves.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import closeGaps from '#msq/omr/frontEnd/closeGaps.js'
import findLines from '#msq/omr/frontEnd/findLines.js'
import groupStaves from '#msq/omr/frontEnd/groupStaves.js'
import joinSplitLines from '#msq/omr/frontEnd/joinSplitLines.js'
import longRunProfile from '#msq/omr/frontEnd/longRunProfile.js'
import otsu from '#msq/omr/frontEnd/otsu.js'
import percentile from '#msq/omr/common/percentile.js'
import percentileU8 from '#msq/omr/common/percentileU8.js'

export default function findStaves (
  gray,
  width,
  height,
  {
    minRunFrac = 0.05,
    relCover = 0.7,
    floorCover = 0.05,
    closePx = 2,
    paperTol = 0,
  } = {}
) {
  let thr = otsu(gray)
  if (paperTol) {
    const paper = percentileU8(gray, 50)
    const ink = percentileU8(gray, 1)
    thr = Math.min(thr, Math.ceil(paper - paperTol * Math.max(1, paper - ink)))
  }
  const raw = new Uint8Array(gray.length)
  for (let i = 0; i < gray.length; i++) {
    raw[i] = gray[i] < thr ? 1 : 0
  }
  const ink = closeGaps(raw, width, height, closePx)
  const minRun = Math.max(8, Math.trunc(minRunFrac * width))
  const { coverage, x0, x1 } = longRunProfile(ink, width, height, minRun)
  const minCover = Math.max(floorCover, relCover * percentile(coverage, 95))
  const lines = joinSplitLines(findLines(coverage, x0, x1, minCover))
  const staves = groupStaves(lines)
  const sps = staves.map((s) => s.spacing).sort((a, b) => a - b)
  return { staves, lines, spacing: sps.length ? sps[sps.length >> 1] : 0 }
}
