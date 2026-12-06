'use strict'

/**
 * One stave of a measure: its clef and its voices.
 *
 * Every voice is opened with `voice`, the first too, though its first unit
 * would open it: the structure is always written out whole.
 */

import serializeClef from '#msq/language/serializer/measure/serializeClef.js'
import serializeVoice from '#msq/language/serializer/measure/serializeVoice.js'

export default function serializeStave (stave, spanGlissandoKeys) {
  const lines = [ 'stave' ]
  if (stave.clef) {
    lines.push(serializeClef(stave.clef))
  }
  const voices = stave.voicesParams || []
  voices.forEach((units) => {
    lines.push('voice', ...serializeVoice(units, spanGlissandoKeys))
  })
  return lines
}
