'use strict'

/**
 * The stem direction of an event: the one the reader saw when it saw one.
 * Otherwise, with more than one voice on the stave the first voice goes up and
 * the others down; with one voice the stem goes down when the notes sit, on
 * average, on the middle line or above it, and up when below.
 *
 * Rests have no stem.
 */

import CLEF_MIDDLE_LINES from '#msq/omr/pageSchema/clefMiddleLines.js'
import diatonicStepOfNote from '#msq/omr/pageSchema/diatonicStepOfNote.js'

export default function calculateStemDirection (event, { clef, voiceIndex, voiceCount }) {
  if (event.kind !== 'note') {
    return null
  }
  if (event.stem === 'up' || event.stem === 'down') {
    return event.stem
  }
  if (voiceCount > 1) {
    return voiceIndex === 0 ? 'up' : 'down'
  }
  const middle = CLEF_MIDDLE_LINES[clef] === undefined ? CLEF_MIDDLE_LINES.G2 : CLEF_MIDDLE_LINES[clef]
  const steps = event.notes.map(diatonicStepOfNote)
  const average = steps.reduce((sum, step) => sum + step, 0) / steps.length
  return average >= middle ? 'down' : 'up'
}
