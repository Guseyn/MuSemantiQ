'use strict'

/**
 * A tremolo, on its own or with the next unit, and its strokes when they are
 * counted.
 */
export default function serializeTremolo (tremoloParams) {
  const strokes = tremoloParams.customNumberOfTremoloStrokes
  const parts = [ tremoloParams.type === 'withNext' ? 'with tremolo with next' : 'with tremolo' ]
  if (strokes) {
    parts.push(`with ${strokes} ${Number(strokes) === 1 ? 'stroke' : 'strokes'}`)
  }
  return parts
}
