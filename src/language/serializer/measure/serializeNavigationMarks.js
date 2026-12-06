'use strict'

/**
 * The marks that tell a player where to go: coda, sign and a repetition note,
 * each at the start or the end of the measure.
 */

import serializeCorrection from '#msq/language/serializer/common/serializeCorrection.js'

export default function serializeNavigationMarks (measure) {
  const lines = []
  const write = (words, mark) => {
    lines.push([
      `${words} at the ${mark.measurePosition} of the measure`,
      serializeCorrection(mark.yCorrection)
    ].filter(Boolean).join(' '))
  }
  if (measure.coda) {
    write('coda', measure.coda)
  }
  if (measure.sign) {
    write('sign', measure.sign)
  }
  if (measure.repetitionNote) {
    write(`repetition note "${measure.repetitionNote.value}"`, measure.repetitionNote)
  }
  return lines
}
