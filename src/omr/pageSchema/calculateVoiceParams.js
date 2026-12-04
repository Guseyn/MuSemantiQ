'use strict'

/**
 * The units of one voice of one stave of one measure, from the voice's events.
 *
 * - A note or rest becomes a unit (`createUnit`).
 * - A gap (time the voice skips, which the page does not show) becomes rests,
 *   as MSQ has no invisible rest; a gap backwards is left out.
 * - A note the reader could not give a length to keeps its written value.
 * - A breath or a caesura becomes a breath mark before the next unit.
 * - A tuplet run becomes a tuplet span over its units, even a run of one unit
 *   (the reader often names one note of a group with a ratio of its own).
 * - What is left of the measure after the first voice is filled with rests,
 *   and a voice longer than the measure is kept as it is.
 *
 * Every unit made from an event is recorded in `context.unitOfEvent`, and
 * everything changed on the way in `context.repairs`.
 */

import keepOctavesWritable from '#msq/omr/pageSchema/keepOctavesWritable.js'
import createUnit from '#msq/omr/pageSchema/createUnit.js'
import createRestUnit from '#msq/omr/pageSchema/createRestUnit.js'
import calculateStemDirection from '#msq/omr/pageSchema/calculateStemDirection.js'
import splitIntoRestValues from '#msq/omr/pageSchema/splitIntoRestValues.js'
import tupletValue from '#msq/omr/pageSchema/tupletValue.js'
import writtenDuration from '#msq/omr/reading/writtenDuration.js'
import parseFraction from '#msq/omr/fraction/parseFraction.js'
import createFraction from '#msq/omr/fraction/createFraction.js'
import addFractions from '#msq/omr/fraction/addFractions.js'
import compareFractions from '#msq/omr/fraction/compareFractions.js'
import subtractFractions from '#msq/omr/fraction/subtractFractions.js'
import multiplyFractions from '#msq/omr/fraction/multiplyFractions.js'
import describeQuarters from '#msq/omr/pageSchema/describeQuarters.js'

export default function calculateVoiceParams (voice, { clef, voiceIndex, voiceCount, measureLength, where }, context) {
  const units = []
  let total = createFraction(0)
  let breathBefore = null
  let run = []

  const closeRun = () => {
    if (run.length > 0) {
      const key = `tuplet-${++context.counters.tuplet}`
      const [ first ] = run
      const last = run[run.length - 1]
      first.unit.tupletMarks = [ ...(first.unit.tupletMarks || []), { key, value: tupletValue(first.event.tuplet) } ]
      last.unit.tupletMarks = [ ...(last.unit.tupletMarks || []), { key, finish: true } ]
    }
    run = []
  }

  for (const event of voice.events) {
    if (event.copied) {
      continue
    }
    if (event.kind === 'gap') {
      closeRun()
      const length = parseFraction(event.duration)
      if (compareFractions(length, createFraction(0)) > 0) {
        const rests = splitIntoRestValues(length)
        if (rests) {
          rests.forEach((value) => units.push(createRestUnit(value)))
          total = addFractions(total, length)
        } else {
          context.repairs.push({ ...where, unit: units.length + 1, kind: 'gap', text: `a skip of ${describeQuarters(length)} cannot be written as rests and was left out` })
        }
      }
      continue
    }
    if (event.kind === 'measureRest') {
      continue
    }
    const unit = createUnit(event, calculateStemDirection(event, { clef, voiceIndex, voiceCount }))
    if (breathBefore) {
      unit.breathMarkBefore = { type: breathBefore }
      breathBefore = null
    }
    units.push(unit)
    context.unitOfEvent.set(event.id, { unit, voiceUnits: units, where: { ...where, unit: units.length } })
    if (keepOctavesWritable(unit) > 0) {
      context.repairs.push({ ...where, unit: units.length, kind: 'octaveRange', text: 'a note below octave 1 or above octave 9 is written in the nearest octave MSQ has' })
    }
    if (event.type === '512th') {
      context.repairs.push({ ...where, unit: units.length, kind: 'shortestValue', text: 'a 512th is written as a 256th' })
    }
    if (!event.grace && compareFractions(parseFraction(event.duration), createFraction(0)) === 0) {
      context.repairs.push({ ...where, unit: units.length, kind: 'unreadDuration', text: 'the rhythm here was not read; the written value is kept' })
    }
    if (event.marks.includes('caesura')) {
      breathBefore = 'double slash'
    } else if (event.marks.includes('breath')) {
      breathBefore = 'comma'
    }
    if (!event.grace) {
      total = addFractions(total, soundingLength(event))
    }
    if (event.tuplet) {
      if (event.tuplet.bracket === 'start' || (run.length > 0 && !sameRatio(run[0].event.tuplet, event.tuplet))) {
        closeRun()
      }
      run.push({ event, unit, index: units.length })
      if (event.tuplet.bracket === 'stop') {
        closeRun()
      }
    } else {
      closeRun()
    }
  }
  closeRun()
  if (breathBefore) {
    context.repairs.push({ ...where, unit: units.length, kind: 'breathAtEnd', text: 'a breath mark after the last unit of the measure was left out' })
  }

  if (measureLength && voiceIndex === 0) {
    const left = subtractFractions(measureLength, total)
    const rests = splitIntoRestValues(left)
    if (compareFractions(left, createFraction(0)) > 0 && units.length > 0 && rests) {
      rests.forEach((value) => units.push(createRestUnit(value)))
      context.repairs.push({ ...where, unit: units.length, kind: 'padded', text: `rests of ${describeQuarters(left)} were added to fill the measure` })
    } else if (compareFractions(left, createFraction(0)) > 0 && units.length > 0) {
      context.repairs.push({ ...where, kind: 'short', text: `the voice is shorter than the measure by ${describeQuarters(left)}` })
    } else if (compareFractions(left, createFraction(0)) < 0) {
      context.repairs.push({ ...where, kind: 'overfull', text: `the voice is longer than the measure by ${describeQuarters(subtractFractions(total, measureLength))}` })
    }
  }
  return units
}

function soundingLength (event) {
  const written = writtenDuration(event.type, event.dots)
  return event.tuplet
    ? multiplyFractions(written, createFraction(event.tuplet.normal, event.tuplet.actual))
    : written
}

function sameRatio (one, other) {
  return one.actual === other.actual && one.normal === other.normal
}
