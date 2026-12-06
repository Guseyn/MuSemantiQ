'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's detect.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

const sigmoid = (v) => Math.fround(1 / (1 + Math.exp(-v)))

export default sigmoid
