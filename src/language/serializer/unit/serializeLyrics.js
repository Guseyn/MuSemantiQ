'use strict'

/**
 * The syllables sung on a unit, each with its dash, its underscore and its
 * nudge.
 */

import serializeCorrection from '#msq/language/serializer/common/serializeCorrection.js'

export default function serializeLyrics (relatedLyrics) {
  return (relatedLyrics || []).map((lyrics) => {
    const syllable = [ `with lyrics "${lyrics.textValue}"` ]
    if (lyrics.dashAfter) {
      syllable.push('followed by dash')
    }
    if (lyrics.underscoreStarts) {
      syllable.push('with underscore starts')
    }
    if (lyrics.underscoreFinishes) {
      syllable.push('where underscore ends')
    }
    const correction = serializeCorrection(lyrics.yCorrection)
    if (correction) {
      syllable.push(correction)
    }
    return syllable.join(' ')
  })
}
