'use strict'

/**
 * The written form of a base duration, or null for one the language has no
 * word for — which should not happen, since the parser only ever produces these
 * and `validatePageSchema` rejects any other.
 *
 * The schema keeps a unit's base duration as a number and counts its dots
 * separately, so the two are written independently: `1/4` and `dotted` rather
 * than one dotted-quarter value.
 */

const DURATIONS = [
  [ 4, '4' ],
  [ 2, '2' ],
  [ 1, '1' ],
  [ 0.5, '1/2' ],
  [ 0.25, '1/4' ],
  [ 0.125, '1/8' ],
  [ 0.0625, '1/16' ],
  [ 0.03125, '1/32' ],
  [ 0.015625, '1/64' ],
  [ 0.0078125, '1/128' ],
  [ 0.00390625, '1/256' ]
]

export default function serializeDuration (unitDuration) {
  const found = DURATIONS.find(([ value ]) => Math.abs(value - unitDuration) < 1e-9)
  return found ? found[1] : null
}
