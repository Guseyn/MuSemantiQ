'use strict'

/**
 * The keys of the glissandos on a page that are written as their own commands,
 * so that the units they touch leave them out.
 */

import collectSpans from '#msq/language/serializer/spans/collectSpans.js'
import isSpanGlissando from '#msq/language/serializer/spans/isSpanGlissando.js'
import locateMeasuresOnLines from '#msq/language/serializer/common/locateMeasuresOnLines.js'

export default function findSpanGlissandoKeys (measures) {
  return new Set(
    collectSpans(measures, locateMeasuresOnLines(measures), 'glissandoMarks')
      .filter((span) => isSpanGlissando(span))
      .map((span) => span.key)
  )
}
