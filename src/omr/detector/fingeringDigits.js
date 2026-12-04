'use strict'

/**
 * Indices of tuplet-number detections that are fingerings.
 * @returns {Set<number>}
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's fingerings.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import ABOVE_SP from '#msq/omr/detector/constants/aboveSp.js'
import BEAM_MIN_CONF from '#msq/omr/detector/constants/beamMinConf.js'
import BEAM_REACH_SP from '#msq/omr/detector/constants/beamReachSp.js'
import BEAM_RISE_SP from '#msq/omr/detector/constants/beamRiseSp.js'
import centreX from '#msq/omr/detector/centreX.js'
import centreY from '#msq/omr/detector/centreY.js'
import medianStaffSpace from '#msq/omr/detector/medianStaffSpace.js'
import NOTE_MIN_CONF from '#msq/omr/detector/constants/noteMinConf.js'
import NUMBER from '#msq/omr/detector/constants/number.js'
import ON_HEAD_SP from '#msq/omr/detector/constants/onHeadSp.js'
import SAME_ROW_SP from '#msq/omr/detector/constants/sameRowSp.js'

export default function fingeringDigits (dets) {
  const sp = medianStaffSpace(dets)
  const notes = dets.filter(
    (d) => d.cls.startsWith('note_') && d.conf >= NOTE_MIN_CONF
  )
  // each digit's note: the head it is centred over
  const anchored = []
  dets.forEach((d, i) => {
    if (d.cls !== NUMBER) {
      return
    }
    let best = null
    for (const n of notes) {
      const dx = Math.abs(centreX(n) - centreX(d))
      const dy = Math.abs(centreY(n) - centreY(d))
      if (
        dx <= ON_HEAD_SP * sp &&
        dy <= ABOVE_SP * sp &&
        (best === null || dy < best.dy)
      ) {
        best = { note: n, dy }
      }
    }
    if (best) {
      anchored.push({ i, digit: d, note: best.note })
    }
  })
  // beam groups: each note joins the nearest beam its stem can reach
  const beams = dets.filter((d) => d.cls === 'beam' && d.conf >= BEAM_MIN_CONF)
  const groupOf = new Map()
  const groups = beams.map(() => [])
  for (const n of notes) {
    let best = -1
    let bestDy = Number.POSITIVE_INFINITY
    beams.forEach((b, k) => {
      const dy = Math.abs(centreY(n) - centreY(b))
      if (
        centreX(n) >= b.xyxy[0] - BEAM_REACH_SP * sp &&
        centreX(n) <= b.xyxy[2] + BEAM_REACH_SP * sp &&
        dy <= BEAM_RISE_SP * sp &&
        dy < bestDy
      ) {
        best = k
        bestDy = dy
      }
    })
    if (best >= 0) {
      groups[best].push(n)
      groupOf.set(n, best)
    }
  }
  for (const g of groups) {
    g.sort((a, b) => centreX(a) - centreX(b))
  }
  const out = new Set()
  for (const A of anchored) {
    const g = groupOf.has(A.note) ? groups[groupOf.get(A.note)] : null
    if (g && g.length >= 3 && (A.note === g[0] || A.note === g[g.length - 1])) {
      out.add(A.i)
    }
  }
  for (let a = 0; a < anchored.length; a++) {
    for (let b = a + 1; b < anchored.length; b++) {
      const A = anchored[a]
      const B = anchored[b]
      if (A.note === B.note) {
        continue
      }
      const sameGroup =
        groupOf.has(A.note) && groupOf.get(A.note) === groupOf.get(B.note)
      if (sameGroup) {
        out.add(A.i)
        out.add(B.i)
        continue
      }
      if (Math.abs(centreY(A.digit) - centreY(B.digit)) > SAME_ROW_SP * sp) {
        continue
      }
      // neighbouring notes: none between them in their band of the staff
      const [ x0, x1 ] = [ centreX(A.note), centreX(B.note) ].sort((p, q) => p - q)
      const y0 = Math.min(centreY(A.note), centreY(B.note)) - 4 * sp
      const y1 = Math.max(centreY(A.note), centreY(B.note)) + 4 * sp
      const between = notes.some(
        (n) =>
          n !== A.note &&
          n !== B.note &&
          centreX(n) > x0 + 0.3 * sp &&
          centreX(n) < x1 - 0.3 * sp &&
          centreY(n) >= y0 &&
          centreY(n) <= y1
      )
      if (!between) {
        out.add(A.i)
        out.add(B.i)
      }
    }
  }
  return out
}
