'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's vocab.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import CLASSES from '#msq/omr/vocabulary/constants/classes.js'
import family from '#msq/omr/vocabulary/family.js'

const FAMILIES = [ ...new Set(CLASSES.map(family)) ].sort()

export default FAMILIES
