'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's staves.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import makeStaffFromLines from '#msq/omr/frontEnd/makeStaffFromLines.js'
import staffAt from '#msq/omr/frontEnd/staffAt.js'
import trials from '#msq/omr/frontEnd/trials.js'

export default function groupStaves (lines, tol = 0.25) {
  const ys = lines.map((l) => l.y)
  if (ys.length < 5) {
    return []
  }
  const found = []
  const seen = new Set()
  for (const [ top, sp ] of trials(ys)) {
    const members = staffAt(ys, top, sp, tol)
    if (!members) {
      continue
    }
    const key = members.join(',')
    if (seen.has(key)) {
      continue
    }
    seen.add(key)
    const run = members.map((m) => lines[m])
    if (
      Math.min(...run.map((l) => l.x1)) <= Math.max(...run.map((l) => l.x0))
    ) {
      continue
    }
    found.push({ score: run.reduce((s, l) => s + l.score, 0), members })
  }
  found.sort((a, b) => b.score - a.score)
  const used = new Set()
  const staves = []
  for (const { members } of found) {
    if (members.every((m) => !used.has(m))) {
      for (const m of members) {
        used.add(m)
      }
      staves.push(makeStaffFromLines(members.map((m) => lines[m])))
    }
  }
  return staves.sort((a, b) => a.top - b.top)
}
