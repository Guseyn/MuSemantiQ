'use strict'

/**
 * A hairpin: crescendo or diminuendo, and where it is drawn. The dynamics it
 * opens and closes with are said on its ends (see `serializeRange.js`).
 */

import writeCommand from '#msq/language/serializer/spans/writeCommand.js'
import serializeSpanPlacement from '#msq/language/serializer/spans/serializeSpanPlacement.js'
import serializeCorrection from '#msq/language/serializer/common/serializeCorrection.js'

export default function serializeDynamicChangeSpan ({ params }, scope, range) {
  const head = [ params.type, serializeSpanPlacement(params) ].filter(Boolean).join(' ')
  return writeCommand(head, scope, range, [ serializeCorrection(params.yCorrection) ])
}
