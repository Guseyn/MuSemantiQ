'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

const CAND_SKIP = new Set([ 'measure', 'barLine' ])

export default CAND_SKIP
