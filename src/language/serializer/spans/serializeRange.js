'use strict'

/**
 * The units a span runs between.
 *
 * Both ends in one measure and on one stave read as one clause, `from unit 1 to
 * unit 4`, under a scope that names that measure. Otherwise each end is its own
 * line and names its own measure. An end can also sit just outside its unit — a
 * slur that starts before the note it is written on, a tuplet bracket closing
 * after the last one — which is said in place of `from` and `to`.
 */

import needsEndpointLines from '#msq/language/serializer/spans/needsEndpointLines.js'
import serializeEndpoint from '#msq/language/serializer/spans/serializeEndpoint.js'

export default function serializeRange (span, kind, inOneMeasure) {
  const opensBefore = span.params.before
  const closesAfter = span.endParams.after
  if (!needsEndpointLines(span, kind, inOneMeasure)) {
    const opens = opensBefore
      ? `starts before unit ${span.start.unitIndex + 1}`
      : `from unit ${span.start.unitIndex + 1}`
    const closes = closesAfter
      ? `finishes after unit ${span.end.unitIndex + 1}`
      : `to unit ${span.end.unitIndex + 1}`
    return [ `${opens} ${closes}` ]
  }
  const through = kind.goesThrough
    ? span.through.map((one) => serializeEndpoint('goes through', one, kind, inOneMeasure, ''))
    : []
  return [
    serializeEndpoint('starts', span.start, kind, inOneMeasure, opensBefore ? 'before' : '', span.params.valueBefore),
    ...through,
    serializeEndpoint('finishes', span.end, kind, inOneMeasure, closesAfter ? 'after' : '', span.params.valueAfter)
  ]
}
