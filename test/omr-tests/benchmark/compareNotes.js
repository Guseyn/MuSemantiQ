'use strict'

/**
 * How far the notes read from a page are from the notes printed on it, as
 * error rates: the edit distance between two sequences, divided by the length
 * of the printed one (OMR-NED, at the level of notes).
 *
 * Both are `{ pitch, measure, onset }` lists, as notesOfPageSchema gives them.
 * Two sequences are compared:
 *
 * - `pitch`: the pitches alone, in the order they sound;
 * - `note`: each note as its pitch and its onset in the measure (to 1/48 of a
 *   quarter), with a bar line between measures, so a note at the wrong time
 *   counts as wrong, and a measure missed or added costs its notes and its bar
 *   line, not every note after it.
 *
 * The error counts are what a person correcting the page has to change, one
 * note (or bar line) at a time.
 */

import editDistance from './editDistance.js'

function noteTokens (notes) {
  const tokens = []
  const measures = notes.length === 0 ? 0 : notes[notes.length - 1].measure + 1
  let index = 0
  for (let measure = 0; measure < measures; measure++) {
    if (measure > 0) {
      tokens.push('|')
    }
    for (; index < notes.length && notes[index].measure === measure; index++) {
      tokens.push(`${notes[index].pitch}@${Math.round(notes[index].onset * 48)}`)
    }
  }
  return tokens
}

export default function compareNotes (printed, read) {
  const printedTokens = noteTokens(printed)
  const pitchErrors = editDistance(printed.map((note) => note.pitch), read.map((note) => note.pitch))
  const noteErrors = editDistance(printedTokens, noteTokens(read))
  const rate = (errors, length) => length === 0 ? (errors === 0 ? 0 : 1) : errors / length
  return {
    printedNotes: printed.length,
    printedTokens: printedTokens.length,
    readNotes: read.length,
    pitchErrors,
    noteErrors,
    pitchErrorRate: rate(pitchErrors, printed.length),
    noteErrorRate: rate(noteErrors, printedTokens.length)
  }
}
