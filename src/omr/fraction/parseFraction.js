'use strict'

/**
 * A fraction from how a reading writes one: `'3/2'`, `'2'`, or a number, which
 * is taken to the nearest 1/48 (the grid the rhythm decoder works on).
 */

import createFraction from '#msq/omr/fraction/createFraction.js'

export default function parseFraction (value) {
  if (typeof value === 'number') {
    return createFraction(Math.round(value * 48), 48)
  }
  const [ n, d ] = String(value).split('/').map(Number)
  return createFraction(n, d === undefined ? 1 : d)
}
