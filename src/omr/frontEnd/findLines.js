'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's staves.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function findLines (coverage, x0, x1, minCover) {
  const lines = []
  const n = coverage.length
  let y = 0
  while (y < n) {
    if (coverage[y] < minCover) {
      y++
      continue
    }
    const s = y
    while (y < n && coverage[y] >= minCover) {
      y++
    }
    let wsum = 0
    let ysum = 0
    let lx0 = Number.POSITIVE_INFINITY
    let lx1 = Number.NEGATIVE_INFINITY
    let score = 0
    for (let r = s; r < y; r++) {
      wsum += coverage[r]
      ysum += r * coverage[r]
      lx0 = Math.min(lx0, x0[r])
      lx1 = Math.max(lx1, x1[r])
      score = Math.max(score, coverage[r])
    }
    lines.push({ y: ysum / wsum, x0: lx0, x1: lx1, thickness: y - s, score })
  }
  return lines
}
