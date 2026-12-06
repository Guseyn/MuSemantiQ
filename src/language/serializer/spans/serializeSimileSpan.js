'use strict'

/**
 * A simile of beats, which stands for a run of units rather than for the one it
 * is written on, so it names that run; nothing for a simile of one unit, which
 * is written on that unit.
 *
 * `beat` repeats one beat, `beats` two; the count says how many times the run
 * is repeated, and has to be said before the units are.
 */

import writeCommand from '#msq/language/serializer/spans/writeCommand.js'
import serializeCorrection from '#msq/language/serializer/common/serializeCorrection.js'

export default function serializeSimileSpan ({ params }, scope, range) {
  if (!params.numberOfBeats) {
    return []
  }
  const head = [
    `repeat of previous ${params.numberOfBeats === 2 ? 'beats' : 'beat'}`,
    params.count && params.count !== 1 ? `${params.count} times` : ''
  ].filter(Boolean).join(' ')
  return writeCommand(head, scope, range, [ serializeCorrection(params.yCorrection) ])
}
