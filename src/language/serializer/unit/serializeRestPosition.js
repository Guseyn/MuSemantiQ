'use strict'

/**
 * The word for a rest's height.
 *
 * The language names three heights; the middle is where a rest goes when
 * nothing is said, so it needs no word. A height between them — which only a
 * page schema built without the parser can hold — takes the nearest. A rest
 * that has to sit at an exact pitch is written at that pitch instead, as
 * `g is rest`.
 */

const REST_POSITIONS = [
  [ 0.5, 'top' ],
  [ 2, '' ],
  [ 3.5, 'bottom' ]
]

export default function serializeRestPosition (positionNumber) {
  if (typeof positionNumber !== 'number') {
    return ''
  }
  return REST_POSITIONS.reduce((nearest, one) =>
    Math.abs(one[0] - positionNumber) < Math.abs(nearest[0] - positionNumber) ? one : nearest
  )[1]
}
