'use strict'

/**
 * One stave of a measure: its clef and its voices.
 *
 * The first voice of a stave is implied by its first unit; the rest are opened
 * explicitly. A first voice with no units has nothing to imply it, so it is
 * opened too, or the next voice's units would fill it.
 */

import serializeClef from '#msq/language/serializer/measure/serializeClef.js'
import serializeVoice from '#msq/language/serializer/measure/serializeVoice.js'

export default function serializeStave (stave, spanGlissandoKeys) {
  const lines = [ 'stave' ]
  if (stave.clef) {
    lines.push(serializeClef(stave.clef))
  }
  const voices = stave.voicesParams || []
  voices.forEach((units, index) => {
    if (index > 0 || (units.length === 0 && voices.length > 1)) {
      lines.push('voice')
    }
    lines.push(...serializeVoice(units, spanGlissandoKeys))
  })
  return lines
}
