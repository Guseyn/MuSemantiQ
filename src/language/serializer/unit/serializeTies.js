'use strict'

/**
 * The ties a unit carries, each written the way the language reaches for it.
 *
 * `tied with next` binds two units side by side, while `tied before` and
 * `tied after` leave a tie hanging off one end — pointing into the previous
 * measure or out of this one — and the `measure` forms name which one.
 */

import serializeTie from '#msq/language/serializer/unit/serializeTie.js'

export default function serializeTies (unit) {
  const parts = []
  if (unit.tiedWithNext) {
    parts.push(serializeTie('is tied with next', unit.tiedWithNext))
  }
  if (unit.tiedBefore) {
    parts.push(serializeTie('is tied before', unit.tiedBefore))
  }
  if (unit.tiedAfter) {
    parts.push(serializeTie('is tied after', unit.tiedAfter))
  }
  if (unit.tiedBeforeMeasure) {
    parts.push(serializeTie(`is tied before measure ${unit.tiedBeforeMeasure.index}`, unit.tiedBeforeMeasure))
  }
  if (unit.tiedAfterMeasure) {
    parts.push(serializeTie(`is tied after measure ${unit.tiedAfterMeasure.index}`, unit.tiedAfterMeasure))
  }
  return parts
}
