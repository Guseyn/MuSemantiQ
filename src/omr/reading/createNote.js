'use strict'

/**
 * One note of a reading from one upstream note event.
 */

import ACCIDENTAL_NAMES from '#msq/omr/reading/accidentalNames.js'
import createNoteConfidence from '#msq/omr/reading/createNoteConfidence.js'

export default function createNote (upstream) {
  return {
    id: upstream.id,
    step: upstream.step,
    octave: upstream.octave,
    alter: upstream.alter,
    accidental: ACCIDENTAL_NAMES[upstream.accidental] || null,
    unpitched: Boolean(upstream.unpitched),
    confidence: upstream.copied ? null : createNoteConfidence(upstream.confidence)
  }
}
