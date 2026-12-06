'use strict'

/**
 * Indices of tuplet-number detections that are fingerings because they come
 * in a row, which `fingeringDigits` (MusicOCR's rule, kept as it is) doesn't
 * catch: two or more digits, each centred over a note head of its own, each
 * with at most one note between its note and the next one's (none, when there
 * are only two), and each at most
 * `ROW_STEP_SP` staff spaces above or below the one before (fingerings follow
 * their notes up and down). Digits over the notes of a sequence one by one,
 * or over every other one, as fingerings go: 5 · 4 · 3 over six sixteenths.
 * A tuplet's number stands once over its group, so two of them are a group
 * apart, two notes or more, and never make such a row: not even two of them,
 * which must stand over neighbouring notes.
 *
 * `dets` are the detector's detections, in page pixels. Returns a Set of
 * their indices.
 */

import ABOVE_SP from '#msq/omr/detector/constants/aboveSp.js'
import NOTE_MIN_CONF from '#msq/omr/detector/constants/noteMinConf.js'
import NUMBER from '#msq/omr/detector/constants/number.js'
import ON_HEAD_SP from '#msq/omr/detector/constants/onHeadSp.js'
import centreX from '#msq/omr/detector/centreX.js'
import centreY from '#msq/omr/detector/centreY.js'
import medianStaffSpace from '#msq/omr/detector/medianStaffSpace.js'

const ROW_STEP_SP = 2.5
const SHORTEST_ROW = 2

export default function fingeringRows (dets) {
  const sp = medianStaffSpace(dets)
  const notes = dets.filter((d) => d.cls.startsWith('note_') && d.conf >= NOTE_MIN_CONF)
  // each digit on the head it is centred over, the nearest one up or down
  const anchored = []
  dets.forEach((d, i) => {
    if (d.cls !== NUMBER) {
      return
    }
    let best = null
    for (const n of notes) {
      const dx = Math.abs(centreX(n) - centreX(d))
      const dy = Math.abs(centreY(n) - centreY(d))
      if (dx <= ON_HEAD_SP * sp && dy <= ABOVE_SP * sp && (best === null || dy < best.dy)) {
        best = { note: n, dy }
      }
    }
    if (best) {
      anchored.push({ i, digit: d, note: best.note })
    }
  })
  anchored.sort((one, other) => centreX(one.note) - centreX(other.note))
  // the notes between two digits' notes, in the band of the staff around them
  const notesBetween = (one, other) => {
    const [ x0, x1 ] = [ centreX(one.note), centreX(other.note) ].sort((p, q) => p - q)
    const y0 = Math.min(centreY(one.note), centreY(other.note)) - 4 * sp
    const y1 = Math.max(centreY(one.note), centreY(other.note)) + 4 * sp
    return notes.filter((n) => n !== one.note && n !== other.note &&
      centreX(n) > x0 + 0.3 * sp && centreX(n) < x1 - 0.3 * sp &&
      centreY(n) >= y0 && centreY(n) <= y1).length
  }
  const follows = (one, other) => other.note !== one.note &&
    centreX(other.note) > centreX(one.note) &&
    Math.abs(centreY(one.digit) - centreY(other.digit)) <= ROW_STEP_SP * sp &&
    notesBetween(one, other) <= 1
  const out = new Set()
  const inRow = new Set()
  for (const start of anchored) {
    if (inRow.has(start)) {
      continue
    }
    const row = [ start ]
    for (const next of anchored) {
      if (!inRow.has(next) && !row.includes(next) && follows(row[row.length - 1], next)) {
        row.push(next)
      }
    }
    // a pair only over neighbouring notes, a longer row may skip one note
    const isRow = row.length > SHORTEST_ROW || (row.length === SHORTEST_ROW && notesBetween(row[0], row[1]) === 0)
    if (isRow) {
      for (const one of row) {
        inRow.add(one)
        out.add(one.i)
      }
    }
  }
  return out
}
