'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import MEASURE_MIN_W from '#msq/omr/frontEnd/constants/measureMinW.js'

const wide = (s) =>
  s.box[2] - s.box[0] >= (MEASURE_MIN_W * (s.box[3] - s.box[1])) / 4

export default wide
