'use strict'

/**
 * Python's a // b on numbers (floor division).
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's py.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

const floorDiv = (a, b) => Math.floor(a / b)

export default floorDiv
