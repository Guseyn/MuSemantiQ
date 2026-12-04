'use strict'

/**
 * A measure's tempo text, its parts joined back together, and its nudge.
 */

import serializeTempoPart from '#msq/language/serializer/measure/serializeTempoPart.js'
import serializeCorrection from '#msq/language/serializer/common/serializeCorrection.js'

export default function serializeTempoMark (tempoMark) {
  return [
    `tempo is "${(tempoMark.textValueParts || []).map(serializeTempoPart).join('')}"`,
    serializeCorrection(tempoMark.yCorrection)
  ].filter(Boolean).join(' ')
}
