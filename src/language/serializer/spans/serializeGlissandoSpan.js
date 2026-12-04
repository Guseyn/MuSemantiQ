'use strict'

/**
 * A glissando that names its ends, or nothing for one written on its unit (see
 * `isSpanGlissando.js`).
 */

import writeCommand from '#msq/language/serializer/spans/writeCommand.js'
import isSpanGlissando from '#msq/language/serializer/spans/isSpanGlissando.js'

export default function serializeGlissandoSpan (span, scope, range) {
  if (!isSpanGlissando(span)) {
    return []
  }
  const { params } = span
  const head = [ 'glissando', params.form ? `as ${params.form}` : '', params.direction || '' ]
  return writeCommand(head.filter(Boolean).join(' '), scope, range)
}
