'use strict'

/**
 * A chord symbol over a unit, with its direction and nudge.
 */

import serializeCorrection from '#msq/language/serializer/common/serializeCorrection.js'

export default function serializeChordLetter (chordLetter) {
  return [
    `with chord "${chordLetter.textValue}"`,
    chordLetter.direction,
    serializeCorrection(chordLetter.yCorrection)
  ].filter(Boolean).join(' ')
}
