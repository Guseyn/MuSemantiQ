'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import Fraction from '#msq/omr/common/Fraction.js'
import TYPE_ORDER from '#msq/omr/vocabulary/constants/typeOrder.js'
import TYPE_QUARTERS from '#msq/omr/vocabulary/constants/typeQuarters.js'

export default function fitValue (q) {
  for (const typ of TYPE_ORDER) {
    const t = TYPE_QUARTERS[typ]
    for (let dots = 0; dots < 3; dots++) {
      if (t.mul(new Fraction(2).sub(new Fraction(1, 2 ** dots))).eq(q)) {
        return [ typ, dots ]
      }
    }
  }
  return null
}
