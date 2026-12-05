'use strict'

/**
 * Time a voice skips right after a grace note, taken out. Where the evidence
 * model read a grace note as an ordinary one (`findGraceHeads` makes it a grace
 * note again), the rhythm it decoded gave it time: a gap in the voice, between
 * the grace note and the note it leans on. A grace note leans on the note right
 * after it, so nothing printed is ever in such a gap.
 *
 * When every voice of a measure then ends before the measure's length, and no
 * stave of it prints a time signature (the meter was decided to fit those
 * gaps), the measure is as long as its longest voice, and the meter goes with
 * it.
 *
 * Changes the reading in place (the mapper's own copy) and returns how many
 * gaps were taken out.
 */

import addFractions from '#msq/omr/fraction/addFractions.js'
import compareFractions from '#msq/omr/fraction/compareFractions.js'
import createFraction from '#msq/omr/fraction/createFraction.js'
import formatFraction from '#msq/omr/fraction/formatFraction.js'
import parseFraction from '#msq/omr/fraction/parseFraction.js'
import meterOfLength from '#msq/omr/pageSchema/meterOfLength.js'

export default function dropGraceGaps (reading) {
  let dropped = 0
  for (const measure of reading.measures) {
    let droppedHere = 0
    for (const stave of measure.staves) {
      for (const voice of (stave ? stave.voices : [])) {
        const events = voice.events.filter((event, index) => {
          const before = voice.events[index - 1]
          const skipped = event.kind === 'gap' && before && before.grace && compareFractions(parseFraction(event.duration || '0'), createFraction(0)) > 0
          droppedHere += skipped ? 1 : 0
          return !skipped
        })
        voice.events = events
      }
    }
    dropped += droppedHere
    const present = measure.staves.filter(Boolean)
    if (droppedHere === 0 || !measure.length || present.some((stave) => stave.timeShown)) {
      continue
    }
    const lengths = present.flatMap((stave) => stave.voices.map((voice) => voice.events
      .reduce((sum, event) => addFractions(sum, parseFraction(event.duration || '0')), createFraction(0))))
    if (lengths.length === 0) {
      continue
    }
    const longest = lengths.reduce((one, other) => compareFractions(one, other) >= 0 ? one : other)
    const meter = meterOfLength(longest)
    if (meter && compareFractions(longest, parseFraction(measure.length)) < 0) {
      measure.length = formatFraction(longest)
      present.forEach((stave) => {
        stave.time = meter
      })
    }
  }
  return dropped
}
