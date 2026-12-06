'use strict'

/**
 * A note centred in its measure, read inside the voice of the notes beside it.
 * MSQ and some engravers print a note that lasts the whole measure in the
 * middle of the bar, over a second voice's notes; the reader then takes it for
 * one of them, in the middle of their run, so the voice lasts two measures and
 * the meter, when none is printed, is decided from that.
 *
 * Such a note takes no room of its own: the notes on each side of it are as far
 * apart as the other notes of the voice are, where a note that really followed
 * them would push the next one away. A note is taken out to a voice of its own,
 * starting the measure, when:
 *
 * - it lasts as long as the other events of its voice together;
 * - it is printed between them, not first or last;
 * - there are three others at least, and the step from the event before it to
 *   the one after it is at most `ROOM` times the smallest step between them.
 *
 * The measure is then as long as that note, and when no stave of it prints a
 * time signature, the meter the reader decided goes with it.
 *
 * The note is marked `centred`, so it is written `is centralized`, as it was
 * printed.
 *
 * Changes the reading in place (the mapper's own copy) and returns how many
 * notes were taken out.
 */

import addFractions from '#msq/omr/fraction/addFractions.js'
import compareFractions from '#msq/omr/fraction/compareFractions.js'
import createFraction from '#msq/omr/fraction/createFraction.js'
import formatFraction from '#msq/omr/fraction/formatFraction.js'
import parseFraction from '#msq/omr/fraction/parseFraction.js'
import subtractFractions from '#msq/omr/fraction/subtractFractions.js'
import meterOfLength from '#msq/omr/pageSchema/meterOfLength.js'

const ROOM = 1.3

export default function separateCentredNotes (reading) {
  let separated = 0
  for (const measure of reading.measures) {
    let length = null
    for (const stave of measure.staves) {
      if (!stave) {
        continue
      }
      for (const voice of [ ...stave.voices ]) {
        const centred = centredNote(voice.events)
        if (!centred) {
          continue
        }
        const duration = parseFraction(centred.duration)
        voice.events = voice.events.filter((event) => event !== centred)
        let onset = createFraction(0)
        for (const event of voice.events) {
          if (event.onset !== null && event.onset !== undefined) {
            event.onset = formatFraction(onset)
          }
          onset = addFractions(onset, parseFraction(event.duration || '0'))
        }
        centred.onset = '0'
        centred.centred = true
        stave.voices.push({ ...voice, events: [ centred ] })
        length = length && compareFractions(length, duration) > 0 ? length : duration
        separated++
      }
    }
    if (length) {
      measure.length = formatFraction(length)
      if (measure.staves.every((stave) => !stave || !stave.timeShown)) {
        const time = meterOfLength(length)
        measure.staves.forEach((stave) => {
          if (stave && time) {
            stave.time = time
          }
        })
      }
    }
  }
  return separated
}

function centredNote (events) {
  const timed = events.filter((event) => event.kind !== 'gap')
  if (timed.length < 4 || timed.some((event) => typeof event.x !== 'number' || event.grace || event.copied)) {
    return null
  }
  const total = events.reduce((sum, event) => addFractions(sum, parseFraction(event.duration || '0')), createFraction(0))
  for (let index = 1; index < timed.length - 1; index++) {
    const one = timed[index]
    if (one.kind !== 'note' || !one.duration) {
      continue
    }
    const duration = parseFraction(one.duration)
    if (compareFractions(subtractFractions(total, duration), duration) !== 0) {
      continue
    }
    const others = timed.filter((event) => event !== one)
    const closest = Math.min(...others.slice(1).map((event, at) => event.x - others[at].x))
    if (closest > 0 && timed[index + 1].x - timed[index - 1].x <= ROOM * closest) {
      return one
    }
  }
  return null
}
