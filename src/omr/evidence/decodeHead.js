'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's read.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import ALTERS from '#msq/omr/vocabulary/constants/alters.js'
import argmaxOf from '#msq/omr/evidence/argmaxOf.js'
import CLASSES from '#msq/omr/vocabulary/constants/classes.js'
import CLEFS from '#msq/omr/vocabulary/constants/clefs.js'
import GRACE from '#msq/omr/vocabulary/constants/grace.js'
import KEYS from '#msq/omr/vocabulary/constants/keys.js'
import POS_MAX from '#msq/omr/vocabulary/constants/posMax.js'
import TIMES from '#msq/omr/vocabulary/constants/times.js'
import TUPLETS from '#msq/omr/vocabulary/constants/tuplets.js'

export default function decodeHead (k, z) {
  const i = argmaxOf(z)
  switch (k) {
    case 'cls':
      return CLASSES[i]
    case 'pos':
      return i - POS_MAX
    case 'alter':
      return ALTERS[i]
    case 'voice':
      return i + 1
    case 'dots':
      return i
    case 'grace':
      return GRACE[i]
    case 'tup':
      return TUPLETS[i]
    case 'key':
      return KEYS[i]
    case 'time':
      return TIMES[i]
    case 'clef':
      return CLEFS[i]
    default:
      throw new Error(`unknown head ${k}`)
  }
}
