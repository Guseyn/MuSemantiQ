'use strict'

/**
 * `one` minus `other`.
 */

import createFraction from '#msq/omr/fraction/createFraction.js'

export default function subtractFractions (one, other) {
  return createFraction(one.n * other.d - other.n * one.d, one.d * other.d)
}
