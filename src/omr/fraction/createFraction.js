'use strict'

/**
 * An exact fraction, reduced, with a positive denominator: `{ n, d }`.
 *
 * Durations are kept as fractions because they are added up and compared to a
 * measure's length, and a sum of floating-point thirds never quite equals one.
 */
export default function createFraction (n, d = 1) {
  if (d === 0) {
    throw new Error('A fraction cannot have a zero denominator')
  }
  const divisor = greatestCommonDivisor(Math.abs(n), Math.abs(d)) || 1
  const sign = d < 0 ? -1 : 1
  return { n: (sign * n) / divisor, d: (sign * d) / divisor }
}

function greatestCommonDivisor (a, b) {
  return b === 0 ? a : greatestCommonDivisor(b, a % b)
}
