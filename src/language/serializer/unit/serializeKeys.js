'use strict'

/**
 * The accidentals a unit carries, as modifiers of the unit.
 *
 * A single-note unit says `with sharp key` and leaves the note implied. In a
 * chord each accidental follows its own note in the note list, so it is written
 * there instead, and nothing is written here.
 */

import serializeKey from '#msq/language/serializer/unit/serializeKey.js'

export default function serializeKeys (unit, isChord) {
  if (isChord) {
    return []
  }
  return (unit.keysParams || []).map(serializeKey)
}
