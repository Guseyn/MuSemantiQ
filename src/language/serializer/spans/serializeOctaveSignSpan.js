'use strict'

/**
 * An octave sign over a run of units: one octave or two, up or down.
 */

import writeCommand from '#msq/language/serializer/spans/writeCommand.js'
import serializeCorrection from '#msq/language/serializer/common/serializeCorrection.js'

export default function serializeOctaveSignSpan ({ params }, scope, range) {
  const octave = params.octaveNumber === '15' ? 'two octaves' : 'octave'
  return writeCommand(`${octave} ${params.direction}`, scope, range, [ serializeCorrection(params.yCorrection) ])
}
