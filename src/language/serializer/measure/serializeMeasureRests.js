'use strict'

/**
 * What stands in for a measure's music: a measure rest, a rest of several
 * measures, or a simile of the one or two measures before.
 */
export default function serializeMeasureRests (measure) {
  const lines = []
  if (measure.isMeasureRest) {
    lines.push('with measure rest')
  }
  if (measure.multiMeasureRestCount) {
    lines.push(`with multi measure rest ${measure.multiMeasureRestCount} times`)
  }
  if (measure.similePreviousMeasureCount) {
    lines.push(`with simile of previous measure ${measure.similePreviousMeasureCount} times`)
  }
  if (measure.simileTwoPreviousMeasuresCount) {
    lines.push(`with simile of two previous measures ${measure.simileTwoPreviousMeasuresCount} times`)
  }
  return lines
}
