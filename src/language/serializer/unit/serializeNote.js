'use strict'

/**
 * A note, with its octave when it is not the default one, and whatever is said
 * about that note alone rather than about the unit.
 *
 * Being a ghost and sitting on another stave both carry on to the notes after,
 * until a note says otherwise, so a note that says otherwise has to be written
 * saying it: `is not ghost`, `on current stave`.
 */
export default function serializeNote (note) {
  const parts = [ `${note.noteName}${note.octaveNumber || ''}` ]
  if (note.isGhost === true) {
    parts.push('is ghost')
  } else if (note.isGhost === false) {
    parts.push('is not ghost')
  }
  if (note.stave) {
    parts.push(`on ${note.stave} stave`)
  }
  return parts.join(' ')
}
