'use strict'

/**
 * Whether the span sits in one measure on one stave, so that a single scope can
 * name where it is and the range need only count units.
 */
export default function isInOneMeasure (span) {
  const { start, end, through } = span
  return [ end, ...through ].every((one) =>
    one.lineIndex === start.lineIndex &&
    one.measureOnLineIndex === start.measureOnLineIndex &&
    one.staveIndex === start.staveIndex
  )
}
