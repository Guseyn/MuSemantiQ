'use strict'

/**
 * A tuplet: its number, its brackets and placement, then its units.
 */

import writeCommand from '#msq/language/serializer/spans/writeCommand.js'
import serializeSpanPlacement from '#msq/language/serializer/spans/serializeSpanPlacement.js'
import serializeCorrection from '#msq/language/serializer/common/serializeCorrection.js'

export default function serializeTupletSpan ({ params }, scope, range) {
  const head = [
    `tuplet ${params.value}`,
    params.withBrackets ? 'with brackets' : '',
    serializeSpanPlacement(params)
  ].filter(Boolean).join(' ')
  return writeCommand(head, scope, range, [ serializeCorrection(params.yCorrection) ])
}
