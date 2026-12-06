'use strict'

/**
 * The tuplet of every event of a voice, as `{ actual, normal, bracket }`, from
 * the ratio upstream read for each event and the brackets it printed.
 *
 * Upstream marks a run's first and last event only when it drew a bracket. So
 * runs are found here: consecutive events with the same ratio, cut where a
 * bracket starts or stops, and otherwise cut when the written values add up to
 * `actual` times the shortest of them — three eighths, or a quarter and an
 * eighth, make one triplet. A ratio the reader could not name is no tuplet.
 *
 * Ratios that are the same speed (`3/2` and `6/4`) are one ratio here: the
 * reader often names the notes of one group with both. The whole run takes the
 * ratio of its first event.
 *
 * The upstream fields the events carried for this are removed.
 */

import writtenDuration from '#msq/omr/reading/writtenDuration.js'
import addFractions from '#msq/omr/fraction/addFractions.js'
import compareFractions from '#msq/omr/fraction/compareFractions.js'
import createFraction from '#msq/omr/fraction/createFraction.js'
import multiplyFractions from '#msq/omr/fraction/multiplyFractions.js'

export default function assignTuplets (events) {
  let run = []
  const closeRun = () => {
    if (run.length > 0) {
      run.forEach((event, index) => {
        event.tuplet.bracket = index === 0 ? 'start' : (index === run.length - 1 ? 'stop' : null)
      })
    }
    run = []
  }
  for (const event of events) {
    const ratio = event.upstreamTuplet
    const isTuplet = ratio && ratio !== 'none' && ratio !== 'other' && event.kind !== 'gap'
    if (!isTuplet) {
      closeRun()
      continue
    }
    const [ actual, normal ] = ratio.split('/').map(Number)
    if (run.length > 0 && (run[0].tuplet.actual * normal !== run[0].tuplet.normal * actual || event.upstreamTupletMark === 'start')) {
      closeRun()
    }
    event.tuplet = run.length > 0
      ? { actual: run[0].tuplet.actual, normal: run[0].tuplet.normal, bracket: null }
      : { actual, normal, bracket: null }
    run.push(event)
    if (event.upstreamTupletMark === 'stop' || isComplete(run, run[0].tuplet.actual)) {
      closeRun()
    }
  }
  closeRun()
  for (const event of events) {
    delete event.upstreamTuplet
    delete event.upstreamTupletMark
  }
  return events
}

function isComplete (run, actual) {
  const values = run.map((event) => writtenDuration(event.type, event.dots))
  const total = values.reduce(addFractions, createFraction(0))
  const shortest = values.reduce((one, other) => compareFractions(one, other) <= 0 ? one : other)
  return compareFractions(total, multiplyFractions(shortest, createFraction(actual))) >= 0
}
