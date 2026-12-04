'use strict'

/**
 * The alteration the key signature gives a step.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's vocab.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import FLAT_ORDER from '#msq/omr/vocabulary/constants/flatOrder.js'
import SHARP_ORDER from '#msq/omr/vocabulary/constants/sharpOrder.js'

export default function keyAlter (step, fifths) {
  if (fifths > 0) {
    return SHARP_ORDER.slice(0, fifths).includes(step) ? 1 : 0
  }
  if (fifths < 0) {
    return FLAT_ORDER.slice(0, -fifths).includes(step) ? -1 : 0
  }
  return 0
}
