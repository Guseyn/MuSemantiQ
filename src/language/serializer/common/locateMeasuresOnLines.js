'use strict'

/**
 * Where every measure of a page sits: its page line, and its number within
 * that line, both counted from zero — the way span and volta commands count
 * them.
 *
 * A line ends at a measure marked `isLastMeasureOnPageLine`, or where the next
 * measure has another `pageLineNumber`.
 */
export default function locateMeasuresOnLines (measures) {
  let lineIndex = 0
  let measureOnLineIndex = 0
  return measures.map((measure, measureIndex) => {
    const location = { lineIndex, measureOnLineIndex }
    const next = measures[measureIndex + 1]
    if (measure.isLastMeasureOnPageLine || (next && next.pageLineNumber !== measure.pageLineNumber)) {
      lineIndex += 1
      measureOnLineIndex = 0
    } else {
      measureOnLineIndex += 1
    }
    return location
  })
}
