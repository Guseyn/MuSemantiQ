'use strict'

/**
 * A length in quarter notes as the fewest rests that make it up, longest first,
 * each as `{ unitDuration, numberOfDots }`: three quarters are a dotted half.
 * Null when rests cannot make it up exactly (a third of a quarter).
 */

import createFraction from '#msq/omr/fraction/createFraction.js'
import compareFractions from '#msq/omr/fraction/compareFractions.js'
import subtractFractions from '#msq/omr/fraction/subtractFractions.js'

const VALUES = [ 4, 2, 1, 1 / 2, 1 / 4, 1 / 8, 1 / 16, 1 / 32, 1 / 64, 1 / 128, 1 / 256 ]

export default function splitIntoRestValues (length) {
  const rests = []
  let left = length
  while (compareFractions(left, createFraction(0)) > 0) {
    const fitting = VALUES.find((value) => compareFractions(quarters(value, 0), left) <= 0)
    if (fitting === undefined) {
      return null
    }
    const dotted = compareFractions(quarters(fitting, 1), left) <= 0 && fitting > 1 / 256
    rests.push(dotted ? { unitDuration: fitting, numberOfDots: 1 } : { unitDuration: fitting })
    left = subtractFractions(left, quarters(fitting, dotted ? 1 : 0))
  }
  return rests
}

function quarters (unitDuration, dots) {
  const base = createFraction(Math.round(unitDuration * 1024), 256)
  return dots === 0 ? base : createFraction(base.n * 3, base.d * 2)
}
