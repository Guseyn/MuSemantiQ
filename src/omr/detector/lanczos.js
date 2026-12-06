'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's image.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import sinc from '#msq/omr/detector/sinc.js'

export default function lanczos (x) {
  return x >= -3 && x < 3 ? sinc(x) * sinc(x / 3) : 0
}
