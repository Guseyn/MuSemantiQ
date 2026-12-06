'use strict'

/**
 * Whether parentheses were put round one note of a chord, by writing them on
 * that note: they then carry the note's index as their id.
 */
export default function isParenthesesOfOneNote (parentheses) {
  return parentheses.id !== undefined &&
    parentheses.appliedToWholeUnit === undefined &&
    parentheses.fromNoteIndex === parentheses.toNoteIndex
}
