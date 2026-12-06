'use strict'

/**
 * The stem direction of an event: the one the reader saw when it saw one,
 * otherwise what `stemDirectionOfNotes` gives its notes. Rests have no stem.
 */

import stemDirectionOfNotes from '#msq/omr/pageSchema/stemDirectionOfNotes.js'

export default function calculateStemDirection (event, layout) {
  if (event.kind !== 'note') {
    return null
  }
  if (event.stem === 'up' || event.stem === 'down') {
    return event.stem
  }
  return stemDirectionOfNotes(event.notes, layout)
}
