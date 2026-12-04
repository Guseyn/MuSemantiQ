'use strict'

/**
 * The parentheses of a unit, as modifiers of the unit.
 *
 * Parentheses come three ways: round the whole unit, round a run of a chord's
 * notes, or round one note of a chord. The last is written on that note in the
 * chord's note list, not here.
 */

import isParenthesesOfOneNote from '#msq/language/serializer/unit/isParenthesesOfOneNote.js'
import serializeOrdinal from '#msq/language/serializer/unit/serializeOrdinal.js'

export default function serializeParentheses (unit, isChord) {
  const parts = []
  for (const parentheses of unit.parentheses || []) {
    if (isParenthesesOfOneNote(parentheses) && isChord) {
      continue
    }
    if (parentheses.appliedToWholeUnit === false) {
      parts.push(
        `with parentheses from ${serializeOrdinal(parentheses.fromNoteIndex)} note` +
        ` to ${serializeOrdinal(parentheses.toNoteIndex)} note`
      )
    } else {
      parts.push('with parentheses')
    }
  }
  return parts
}
