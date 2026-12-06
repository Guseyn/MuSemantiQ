'use strict'

/**
 * Where an articulation or mark of one unit sits, written as the language
 * words it: its direction, against the stave when it says so, and its nudge.
 */

import serializeCorrection from '#msq/language/serializer/common/serializeCorrection.js'

export default function serializePlacement (params) {
  const words = []
  if (params.direction) {
    words.push(params.aboveBelowOverUnderStaveLines
      ? `${params.direction === 'up' ? 'above' : 'below'} stave`
      : params.direction)
  } else if (params.aboveBelowOverUnderStaveLines) {
    words.push('above stave')
  }
  const correction = serializeCorrection(params.yCorrection)
  if (correction) {
    words.push(correction)
  }
  return words.join(' ')
}
