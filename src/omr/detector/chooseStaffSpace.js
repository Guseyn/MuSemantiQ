'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's detect.js (staffSpace there),
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import SPACE_AGREE from '#msq/omr/detector/constants/spaceAgree.js'

export default function chooseStaffSpace (ink, boxes) {
  if (ink <= 0 || (boxes > 0 && Math.abs(ink / boxes - 1) > SPACE_AGREE)) {
    return boxes
  }
  return ink
}
