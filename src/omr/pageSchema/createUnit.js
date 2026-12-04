'use strict'

/**
 * A unit of the page schema from one note or rest event of a reading: its
 * notes and printed accidentals, its value, stem, beam, grace and marks.
 * Spans and directions are put on the units later, once every unit of the page
 * exists.
 *
 * Only what is printed is written: an accidental the key or an earlier one in
 * the measure already gives is not, as MSQ applies those itself.
 */

import unitDurationOfType from '#msq/omr/pageSchema/unitDurationOfType.js'
import ARTICULATION_NAMES from '#msq/omr/pageSchema/articulationNames.js'
import KEY_TYPE_NAMES from '#msq/omr/pageSchema/keyTypeNames.js'

export default function createUnit (event, stemDirection) {
  const unit = event.kind === 'rest'
    ? { notes: [ { id: 0, positionNumber: 2 } ], isRest: true }
    : {
        notes: event.notes.map((note, index) => ({
          noteName: note.step.toLowerCase(),
          octaveNumber: `${note.octave}`,
          id: index
        }))
      }
  unit.unitDuration = unitDurationOfType(event.type)
  if (event.dots > 0) {
    unit.numberOfDots = event.dots
  }
  if (stemDirection) {
    unit.stemDirection = stemDirection
  }
  const keysParams = event.notes
    .map((note, index) => ({ note, index }))
    .filter(({ note }) => KEY_TYPE_NAMES[note.accidental])
    .map(({ note, index }) => ({
      noteName: note.step.toLowerCase(),
      octaveNumber: `${note.octave}`,
      keyType: KEY_TYPE_NAMES[note.accidental],
      id: index
    }))
  if (keysParams.length > 0) {
    unit.keysParams = keysParams
  }
  if (event.grace) {
    unit.isGrace = true
    if (event.grace === 'acciaccatura') {
      unit.hasGraceCrushLine = true
    }
  }
  const articulationParams = event.marks
    .filter((mark) => ARTICULATION_NAMES[mark])
    .map((mark) => ({ name: ARTICULATION_NAMES[mark] }))
  if (articulationParams.length > 0) {
    unit.articulationParams = articulationParams
  }
  if (event.arpeggiate && event.notes.length > 1) {
    unit.arpeggiated = {}
  }
  if (event.kind === 'note' && unit.unitDuration <= 1 / 8 && !event.grace) {
    const primary = event.beams.find((beam) => beam.level === 1)
    unit.beamedWithNext = Boolean(primary && (primary.value === 'begin' || primary.value === 'continue'))
  }
  return unit
}
