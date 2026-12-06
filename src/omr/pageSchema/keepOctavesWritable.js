'use strict'

/**
 * MSQ writes octaves 1 to 9 only. A note read outside them (on a page read
 * with the wrong clef, say, its ledger lines counted far below the stave) is
 * moved by whole octaves to the nearest one MSQ can write, with its printed
 * accidental. Returns how many notes of the unit were moved, so the caller
 * can record the repair; the unit is changed in place.
 */

const LOWEST_OCTAVE = 1
const HIGHEST_OCTAVE = 9

function writableOctave (octaveNumber) {
  return `${Math.min(HIGHEST_OCTAVE, Math.max(LOWEST_OCTAVE, Number(octaveNumber)))}`
}

export default function keepOctavesWritable (unit) {
  let moved = 0
  for (const note of unit.notes) {
    if (note.octaveNumber !== undefined && writableOctave(note.octaveNumber) !== note.octaveNumber) {
      note.octaveNumber = writableOctave(note.octaveNumber)
      moved++
    }
  }
  for (const key of unit.keysParams || []) {
    key.octaveNumber = writableOctave(key.octaveNumber)
  }
  return moved
}
