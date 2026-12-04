'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's staves.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import median from '#msq/omr/common/median.js'

export default function joinSplitLines (lines, frac = 0.3) {
  if (lines.length < 2) {
    return lines
  }
  const diffs = []
  for (let i = 1; i < lines.length; i++) {
    diffs.push(lines[i].y - lines[i - 1].y)
  }
  const typical = median(diffs)
  const out = [ lines[0] ]
  for (const line of lines.slice(1)) {
    const prev = out[out.length - 1]
    if (line.y - prev.y >= frac * typical) {
      out.push(line)
      continue
    }
    const w0 = prev.score * prev.thickness
    const w1 = line.score * line.thickness
    out[out.length - 1] = {
      y: (prev.y * w0 + line.y * w1) / (w0 + w1),
      x0: Math.min(prev.x0, line.x0),
      x1: Math.max(prev.x1, line.x1),
      thickness: prev.thickness + line.thickness,
      score: Math.max(prev.score, line.score),
    }
  }
  return out
}
