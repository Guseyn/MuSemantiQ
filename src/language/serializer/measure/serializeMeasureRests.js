'use strict'

/**
 * What stands in for a measure's music: a measure rest, a rest of several
 * measures, or a simile of the one or two measures before.
 *
 * The `with …` forms are taken only among the first commands of a measure, so
 * they come right after its bar lines. With `standalone`, they are written in
 * the forms that can go anywhere in it; there `multi measure rest` alone says
 * that it is a measure rest too, and a second `measure rest` would open a new
 * measure.
 */
export default function serializeMeasureRests (measure, { standalone = false } = {}) {
  const lines = []
  const prefix = standalone ? '' : 'with '
  if (measure.isMeasureRest && !(standalone && measure.multiMeasureRestCount)) {
    lines.push(`${prefix}measure rest`)
  }
  if (measure.multiMeasureRestCount) {
    lines.push(`${prefix}multi measure rest ${measure.multiMeasureRestCount} times`)
  }
  if (measure.similePreviousMeasureCount) {
    lines.push(`${prefix}simile of previous measure ${measure.similePreviousMeasureCount} times`)
  }
  if (measure.simileTwoPreviousMeasuresCount) {
    lines.push(`${prefix}simile of two previous measures ${measure.simileTwoPreviousMeasuresCount} times`)
  }
  return lines
}
