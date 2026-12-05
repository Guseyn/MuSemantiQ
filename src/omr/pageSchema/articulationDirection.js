'use strict'

/**
 * Where an articulation goes, `up` or `down`, as an engraver puts it. MSQ
 * draws every articulation above unless told, so a staccato on a note with its
 * stem up would sit at the end of the stem instead of by the head.
 *
 * - With more than one voice on the stave, each voice keeps its marks on its
 *   own side: the first voice above, the others below.
 * - Otherwise, staccato, spiccato, accent and tenuto go by the head, on the
 *   side away from the stem; the rest (fermata, marcato, bowings, harmonics,
 *   ornaments) above. A unit with no stem (a rest, a whole note) has them
 *   above.
 */

const BY_THE_HEAD = new Set([ 'staccato', 'spiccato', 'accent', 'tenuto' ])

export default function articulationDirection (name, stemDirection, { voiceIndex, voiceCount }) {
  if (voiceCount > 1) {
    return voiceIndex === 0 ? 'up' : 'down'
  }
  if (BY_THE_HEAD.has(name) && stemDirection === 'up') {
    return 'down'
  }
  return 'up'
}
