'use strict'

/**
 * The MSQ unit duration of a note value, where a whole note is 1. MSQ stops at
 * 1/256, so a 512th is written as one (the mapper records that as a repair).
 */
const UNIT_DURATIONS = {
  long: 4,
  breve: 2,
  whole: 1,
  half: 1 / 2,
  quarter: 1 / 4,
  eighth: 1 / 8,
  '16th': 1 / 16,
  '32nd': 1 / 32,
  '64th': 1 / 64,
  '128th': 1 / 128,
  '256th': 1 / 256,
  '512th': 1 / 256
}

export default function unitDurationOfType (type) {
  return UNIT_DURATIONS[type] || 1 / 4
}
