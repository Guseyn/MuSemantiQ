'use strict'

/**
 * Which note of a chord each accidental belongs to: one entry of `keysParams`
 * per note, or none.
 *
 * An accidental names its note by pitch, not by position, and a chord can hold
 * the same pitch twice — `c c sharp`, a natural and a sharp a semitone apart. So
 * each entry goes to one note only, the last of that pitch not already taken,
 * and the entries are handed out in their own order so that they come back in
 * it.
 */
export default function assignKeysToNotes (unit, notes) {
  const keyOfNote = new Array(notes.length)
  for (const key of unit.keysParams || []) {
    for (let index = notes.length - 1; index >= 0; index--) {
      const note = notes[index]
      if (
        keyOfNote[index] === undefined &&
        note.noteName === key.noteName &&
        (note.octaveNumber || '') === (key.octaveNumber || '')
      ) {
        keyOfNote[index] = key
        break
      }
    }
  }
  return keyOfNote
}
