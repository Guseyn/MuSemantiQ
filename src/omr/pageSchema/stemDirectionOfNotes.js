'use strict'

/**
 * The stem direction notes get when nothing on the page says it: with more
 * than one voice on the stave, the first voice goes up and the others down;
 * with one, the note farthest from the middle line decides, as an engraver
 * does: down when it is above the line or on it, up when below.
 *
 * `notes` are those of one unit, or of every unit of a beamed group, which
 * has one direction for all its stems. Null for no notes.
 */

import CLEF_MIDDLE_LINES from '#msq/omr/pageSchema/clefMiddleLines.js'
import diatonicStepOfNote from '#msq/omr/pageSchema/diatonicStepOfNote.js'

export default function stemDirectionOfNotes (notes, { clef, voiceIndex, voiceCount }) {
  if (notes.length === 0) {
    return null
  }
  if (voiceCount > 1) {
    return voiceIndex === 0 ? 'up' : 'down'
  }
  const middle = CLEF_MIDDLE_LINES[clef] === undefined ? CLEF_MIDDLE_LINES.G2 : CLEF_MIDDLE_LINES[clef]
  const steps = notes.map(diatonicStepOfNote)
  const above = Math.max(...steps) - middle
  const below = middle - Math.min(...steps)
  return above >= below ? 'down' : 'up'
}
