'use strict'

/**
 * The product of two fractions.
 */

import createFraction from '#msq/omr/fraction/createFraction.js'

export default function multiplyFractions (one, other) {
  return createFraction(one.n * other.n, one.d * other.d)
}
