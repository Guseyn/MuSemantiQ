'use strict'

/**
 * A breath mark set before a unit: a comma or two slashes, and its nudge.
 */

import serializeCorrection from '#msq/language/serializer/common/serializeCorrection.js'

export default function serializeBreathMark (breathMark) {
  const type = breathMark.type === 'double slash' ? 'double slashes' : 'comma'
  return [ `with breath ${type} before`, serializeCorrection(breathMark.yCorrection) ]
    .filter(Boolean).join(' ')
}
