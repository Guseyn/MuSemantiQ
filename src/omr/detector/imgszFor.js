'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's detect.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import IMGSZ_MAX from '#msq/omr/detector/constants/imgszMax.js'
import IMGSZ_MIN from '#msq/omr/detector/constants/imgszMin.js'
import pyRound from '#msq/omr/common/pyRound.js'
import TARGET_SP from '#msq/omr/detector/constants/targetSp.js'

export default function imgszFor (staffSpace, longSide, target = TARGET_SP) {
  if (staffSpace <= 0) {
    return 2048
  }
  return Math.trunc(
    Math.min(
      IMGSZ_MAX,
      Math.max(IMGSZ_MIN, pyRound((longSide * target) / staffSpace / 32) * 32)
    )
  )
}
