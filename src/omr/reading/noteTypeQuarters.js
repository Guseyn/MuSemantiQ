'use strict'

/**
 * How long each note value is, in quarter notes.
 */

import createFraction from '#msq/omr/fraction/createFraction.js'

const NOTE_TYPE_QUARTERS = {
  long: createFraction(16),
  breve: createFraction(8),
  whole: createFraction(4),
  half: createFraction(2),
  quarter: createFraction(1),
  eighth: createFraction(1, 2),
  '16th': createFraction(1, 4),
  '32nd': createFraction(1, 8),
  '64th': createFraction(1, 16),
  '128th': createFraction(1, 32),
  '256th': createFraction(1, 64),
  '512th': createFraction(1, 128)
}

export default NOTE_TYPE_QUARTERS
