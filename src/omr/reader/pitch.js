'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import floorDiv from '#msq/omr/common/floorDiv.js'
import MID_LINE from '#msq/omr/reader/constants/midLine.js'
import pyMod from '#msq/omr/common/pyMod.js'
import STEPS from '#msq/omr/reader/constants/steps.js'

export default function pitch (clef, pos) {
  const idx = (MID_LINE[clef] ?? 34) + pos
  return [ STEPS[pyMod(idx, 7)], floorDiv(idx, 7) ]
}
