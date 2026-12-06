'use strict'

/**
 * A length in quarter notes that plain rests cannot make up (a skip of a third
 * of a quarter, left between notes read as triplets), as rests under a tuplet:
 * `{ tuplet: { actual, normal }, rests }`, the rests being what
 * `splitIntoRestValues` makes of the length the tuplet stretches it to. A
 * triplet is tried first, then a quintuplet and a sextuplet. Null when none of
 * them makes it up either.
 */

import splitIntoRestValues from '#msq/omr/pageSchema/splitIntoRestValues.js'
import multiplyFractions from '#msq/omr/fraction/multiplyFractions.js'
import createFraction from '#msq/omr/fraction/createFraction.js'

const RATIOS = [ { actual: 3, normal: 2 }, { actual: 5, normal: 4 }, { actual: 6, normal: 4 }, { actual: 7, normal: 4 } ]

export default function splitIntoTupletRests (length) {
  for (const tuplet of RATIOS) {
    const rests = splitIntoRestValues(multiplyFractions(length, createFraction(tuplet.actual, tuplet.normal)))
    if (rests) {
      return { tuplet, rests }
    }
  }
  return null
}
