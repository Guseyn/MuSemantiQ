'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's read.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

const PRIOR_HEADS = new Set([ 'real', 'cls', 'dots', 'pos', 'voice', 'grace' ])

export default PRIOR_HEADS
