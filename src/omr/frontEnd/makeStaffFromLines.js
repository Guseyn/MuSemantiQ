'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's staves.js (makeStaff there),
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function makeStaffFromLines (lines) {
  const top = lines[0].y
  const bottom = lines[lines.length - 1].y
  return {
    lines,
    top,
    bottom,
    spacing: (bottom - top) / (lines.length - 1),
    x0: Math.min(...lines.map((l) => l.x0)),
    x1: Math.max(...lines.map((l) => l.x1)),
  }
}
