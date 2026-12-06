'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's vocab.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import CLASSES from '#msq/omr/vocabulary/constants/classes.js'

const CLS_ID = Object.fromEntries(CLASSES.map((c, i) => [ c, i ]))

export default CLS_ID
