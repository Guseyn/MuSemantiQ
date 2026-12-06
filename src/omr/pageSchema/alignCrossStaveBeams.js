'use strict'

/**
 * The notes of a beamed group that crosses to the other stave
 * (`reading.crossStaveBeams`, event ids left to right), put one after the
 * other in time. The reader takes where each note starts from the evidence
 * model, stave by stave, and for such a group it often starts the notes on the
 * second stave too early, overlapping those on the first. Under one beam they
 * follow each other: a note that comes after one on the other stave starts
 * where that one ends.
 *
 * It moves the note, and what comes after it in its voice, by changing the
 * gap the reader put before it, or adding one; a note can be moved earlier
 * only by as much as the gap before it is long. Changes the reading in place
 * (the mapper's own copy) and returns how many notes were moved.
 */

import addFractions from '#msq/omr/fraction/addFractions.js'
import compareFractions from '#msq/omr/fraction/compareFractions.js'
import createFraction from '#msq/omr/fraction/createFraction.js'
import formatFraction from '#msq/omr/fraction/formatFraction.js'
import parseFraction from '#msq/omr/fraction/parseFraction.js'
import subtractFractions from '#msq/omr/fraction/subtractFractions.js'

export default function alignCrossStaveBeams (reading) {
  if (!reading.crossStaveBeams || reading.crossStaveBeams.length === 0) {
    return 0
  }
  const where = new Map()
  reading.measures.forEach((measure) => {
    measure.staves.forEach((stave, staveIndex) => {
      for (const voice of (stave ? stave.voices : [])) {
        for (const event of voice.events) {
          where.set(event.id, { event, voice, staveIndex })
        }
      }
    })
  })
  const startOf = ({ event, voice }) => voice.events
    .slice(0, voice.events.indexOf(event))
    .reduce((sum, one) => addFractions(sum, parseFraction(one.duration || '0')), createFraction(0))
  let moved = 0
  let gaps = 0
  for (const group of reading.crossStaveBeams) {
    for (let index = 1; index < group.length; index++) {
      const previous = where.get(group[index - 1])
      const current = where.get(group[index])
      if (!previous || !current || previous.staveIndex === current.staveIndex || previous.voice === current.voice) {
        continue
      }
      const wanted = addFractions(startOf(previous), parseFraction(previous.event.duration || '0'))
      const shift = subtractFractions(wanted, startOf(current))
      const sign = compareFractions(shift, createFraction(0))
      if (sign === 0) {
        continue
      }
      const events = current.voice.events
      const at = events.indexOf(current.event)
      const before = events[at - 1]
      if (before && before.kind === 'gap') {
        const length = addFractions(parseFraction(before.duration), shift)
        const left = compareFractions(length, createFraction(0))
        if (left < 0) {
          continue
        }
        if (left === 0) {
          events.splice(at - 1, 1)
        } else {
          before.duration = formatFraction(length)
        }
      } else if (sign > 0) {
        events.splice(at, 0, { id: `aligned-${++gaps}`, kind: 'gap', duration: formatFraction(shift), onset: null, notes: [], beams: [], marks: [], copied: false })
      } else {
        continue
      }
      moved++
    }
  }
  return moved
}
