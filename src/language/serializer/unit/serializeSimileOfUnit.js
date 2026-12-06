'use strict'

/**
 * A simile written on the unit it stands for, or nothing.
 *
 * A simile that stands for a single unit is written on that unit; one that
 * stands for a run of them counts beats instead, and becomes its own command
 * naming the run it repeats (see `spans/serializeSimileSpan.js`).
 */

import serializeCorrection from '#msq/language/serializer/common/serializeCorrection.js'

export default function serializeSimileOfUnit (simileMark) {
  if (!simileMark || !simileMark.count || simileMark.numberOfBeats) {
    return []
  }
  return [ [ `repeat ${simileMark.count} times`, serializeCorrection(simileMark.yCorrection) ]
    .filter(Boolean).join(' ') ]
}
