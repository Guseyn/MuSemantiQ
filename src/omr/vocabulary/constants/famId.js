'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's vocab.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import FAMILIES from '#msq/omr/vocabulary/constants/families.js'

const FAM_ID = Object.fromEntries(FAMILIES.map((f, i) => [ f, i ]))

export default FAM_ID
