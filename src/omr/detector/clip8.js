'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's image.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import ONE from '#msq/omr/detector/constants/one.js'

export default function clip8 (v) {
  if (v >= ONE * 256) {
    return 255
  }
  if (v <= 0) {
    return 0
  }
  return Math.floor(v / ONE)
}
