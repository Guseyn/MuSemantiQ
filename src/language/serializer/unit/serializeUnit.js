'use strict'

/**
 * One unit of a voice, as the lines of MSQ that produce it.
 *
 * A unit is a chord, a single note or a rest, plus everything hanging off it:
 * its duration and dots, stem direction, beaming, accidentals, articulations,
 * ties and tremolos, and the marks that attach to it rather than span from it.
 * Marks that span several units — slurs, tuplets, hairpins — are not written
 * here; they become their own commands once the whole page is known.
 *
 * A rest is placed one of three ways: at a named height (`top rest`), at the
 * pitch of a note (`g is rest`), or at the pitches of a chord (`chord, is
 * rest`). The last two keep their notes, so they are written as notes are.
 *
 * The list of notes under a `chord` runs on until something ends it, so a
 * blank line follows it: without one the next unit's note would be read as
 * another member of this chord.
 */

import serializeDuration from '#msq/language/serializer/unit/serializeDuration.js'
import serializeModifiers from '#msq/language/serializer/unit/serializeModifiers.js'
import serializeRestPosition from '#msq/language/serializer/unit/serializeRestPosition.js'
import serializeNote from '#msq/language/serializer/unit/serializeNote.js'
import assignKeysToNotes from '#msq/language/serializer/unit/assignKeysToNotes.js'
import serializeKeyOfNote from '#msq/language/serializer/unit/serializeKeyOfNote.js'
import noteHasParentheses from '#msq/language/serializer/unit/noteHasParentheses.js'

export default function serializeUnit (unit, previousUnit) {
  const duration = serializeDuration(unit.unitDuration)
  const notes = unit.notes || []
  const restIsPitched = unit.isRest && notes.some((note) => note.noteName)
  const isChord = (!unit.isRest || restIsPitched) && notes.length > 1
  const parts = serializeModifiers(unit, isChord, Boolean(previousUnit && previousUnit.beamedWithNext))
  if (restIsPitched) {
    parts.unshift('is rest')
  }

  if (unit.isRest && !restIsPitched) {
    const position = serializeRestPosition((notes[0] || {}).positionNumber)
    return [ [ [ duration, position, 'rest' ].filter(Boolean).join(' '), ...parts ].join(', ') ]
  }

  if (restIsPitched && !isChord) {
    const head = [ duration, notes.map(serializeNote).join(' '), parts.shift() ].filter(Boolean).join(' ')
    return [ [ head, ...parts ].join(', ') ]
  }

  if (isChord) {
    const head = [ [ duration, 'chord' ].filter(Boolean).join(' '), ...parts ].join(', ')
    const keyOfNote = assignKeysToNotes(unit, notes)
    return [
      head,
      notes.map((note, index) =>
        `${serializeNote(note)}${serializeKeyOfNote(keyOfNote[index])}` +
        (noteHasParentheses(unit, index) ? ' with parentheses' : '')
      ).join(', '),
      ''
    ]
  }

  const head = [ duration, notes.map(serializeNote).join(' ') ].filter(Boolean).join(' ')
  return [ [ head, ...parts ].join(', ') ]
}
