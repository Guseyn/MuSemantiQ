'use strict'

/**
 * A span that runs from one page line into the next, cut into one span per
 * line; any other span as it is.
 *
 * The language cannot say such a span: both ends of a span command share its
 * line. The parser never makes one, but a page schema built some other way can,
 * and writing it as it is would quietly land its far end on the wrong unit. So
 * it is cut where the lines break: the part on each line runs to the last unit
 * of that line, and the part on the next starts at its first unit, in the same
 * stave and voice, keeping the span's own parameters. The pieces keep its key
 * and stay in its place among the others.
 */

import unitAtLineEdge from '#msq/language/serializer/spans/unitAtLineEdge.js'
import withoutEndFlags from '#msq/language/serializer/spans/withoutEndFlags.js'

export default function splitAtLineBreaks (span, measures, locations) {
  const lineIndexes = [ ...new Set(span.occurrences.map((one) => one.lineIndex)) ]
  if (lineIndexes.length < 2) {
    return [ span ]
  }
  const first = span.occurrences[0]
  const startParams = withoutEndFlags(first.mark)
  return lineIndexes.map((lineIndex, pieceIndex) => {
    const onLine = span.occurrences.filter((one) => one.lineIndex === lineIndex)
    const isFirstPiece = pieceIndex === 0
    const isLastPiece = pieceIndex === lineIndexes.length - 1
    const opening = isFirstPiece
      ? onLine[0]
      : unitAtLineEdge(measures, locations, lineIndex, first, 'first', startParams) || onLine[0]
    const closing = isLastPiece
      ? onLine[onLine.length - 1]
      : unitAtLineEdge(measures, locations, lineIndex, first, 'last', { key: startParams.key, finish: true }) ||
        onLine[onLine.length - 1]
    const middle = onLine.filter((one) => one !== opening && one !== closing)
    return { key: span.key, occurrences: [ opening, ...middle, closing ] }
  })
}
