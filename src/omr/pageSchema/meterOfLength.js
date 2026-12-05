'use strict'

/**
 * A meter for a measure that lasts `length` quarter notes (a fraction), as a
 * reading writes it: `'n/4'` when it is a whole number of quarters, `'n/8'`
 * when of eighths, and null otherwise.
 */

export default function meterOfLength ({ n, d }) {
  if (n <= 0) {
    return null
  }
  if (d === 1) {
    return `${n}/4`
  }
  return d === 2 ? `${n}/8` : null
}
