'use strict'

/**
 * The written value of a note type with its dots, in quarter notes, before any
 * tuplet: a dotted quarter is `3/2`.
 */

import NOTE_TYPE_QUARTERS from '#msq/omr/reading/noteTypeQuarters.js'
import createFraction from '#msq/omr/fraction/createFraction.js'
import multiplyFractions from '#msq/omr/fraction/multiplyFractions.js'

export default function writtenDuration (type, dots = 0) {
  const base = NOTE_TYPE_QUARTERS[type] || createFraction(1)
  // Each dot adds half of what the one before it added: 2 - 1/2^dots times the base.
  return multiplyFractions(base, createFraction(2 ** (dots + 1) - 1, 2 ** dots))
}
