'use strict'

/**
 * The one stem direction of a beamed group: the one the reader saw on most of
 * its notes (on a tie, the first it saw), and when it saw none, what
 * `stemDirectionOfNotes` gives all the notes of the group together. The reader
 * sees each stem on its own, so a group can come out with stems both ways,
 * which a beam can't join.
 */

import stemDirectionOfNotes from '#msq/omr/pageSchema/stemDirectionOfNotes.js'

export default function calculateGroupStemDirection (events, layout) {
  const seen = events.map((event) => event.stem).filter((stem) => stem === 'up' || stem === 'down')
  if (seen.length > 0) {
    const ups = seen.filter((stem) => stem === 'up').length
    const downs = seen.length - ups
    return ups === downs ? seen[0] : (ups > downs ? 'up' : 'down')
  }
  return stemDirectionOfNotes(events.flatMap((event) => event.notes), layout)
}
