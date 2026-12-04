'use strict'

/**
 * The sum of two fractions.
 */

import createFraction from '#msq/omr/fraction/createFraction.js'

export default function addFractions (one, other) {
  return createFraction(one.n * other.d + other.n * one.d, one.d * other.d)
}
