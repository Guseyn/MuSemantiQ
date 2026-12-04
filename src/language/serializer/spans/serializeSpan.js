'use strict'

/**
 * The command for one span of one kind, or none when it is written on its unit
 * instead.
 *
 * What is common to every kind — the scope and the range — is worked out here;
 * the head, and anything after the range, is the kind's own.
 */

import isInOneMeasure from '#msq/language/serializer/spans/isInOneMeasure.js'
import serializeSpanScope from '#msq/language/serializer/spans/serializeSpanScope.js'
import serializeRange from '#msq/language/serializer/spans/serializeRange.js'
import serializeTupletSpan from '#msq/language/serializer/spans/serializeTupletSpan.js'
import serializeSlurSpan from '#msq/language/serializer/spans/serializeSlurSpan.js'
import serializeGlissandoSpan from '#msq/language/serializer/spans/serializeGlissandoSpan.js'
import serializeSimileSpan from '#msq/language/serializer/spans/serializeSimileSpan.js'
import serializeOctaveSignSpan from '#msq/language/serializer/spans/serializeOctaveSignSpan.js'
import serializeDynamicChangeSpan from '#msq/language/serializer/spans/serializeDynamicChangeSpan.js'

const SERIALIZE_SPAN_OF_KIND = {
  tupletMarks: serializeTupletSpan,
  slurMarks: serializeSlurSpan,
  glissandoMarks: serializeGlissandoSpan,
  simileMark: serializeSimileSpan,
  octaveSignMark: serializeOctaveSignSpan,
  dynamicChangeMark: serializeDynamicChangeSpan
}

export default function serializeSpan (span, kind, pageHasManyLines) {
  const serializeSpanOfKind = SERIALIZE_SPAN_OF_KIND[kind.field]
  if (!serializeSpanOfKind) {
    return []
  }
  const inOneMeasure = isInOneMeasure(span)
  return serializeSpanOfKind(
    span,
    serializeSpanScope(span, kind, pageHasManyLines, inOneMeasure),
    serializeRange(span, kind, inOneMeasure)
  )
}
