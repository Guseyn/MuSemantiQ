'use strict'

/**
 * A rest unit of the page schema.
 */
export default function createRestUnit ({ unitDuration, numberOfDots }, extra = {}) {
  const unit = { notes: [ { id: 0, positionNumber: 2 } ], isRest: true, unitDuration }
  if (numberOfDots) {
    unit.numberOfDots = numberOfDots
  }
  return Object.assign(unit, extra)
}
