'use strict'

/**
 * Whether one note of a chord is in parentheses of its own.
 */

import isParenthesesOfOneNote from '#msq/language/serializer/unit/isParenthesesOfOneNote.js'

export default function noteHasParentheses (unit, noteIndex) {
  return (unit.parentheses || []).some(
    (one) => isParenthesesOfOneNote(one) && one.fromNoteIndex === noteIndex
  )
}
