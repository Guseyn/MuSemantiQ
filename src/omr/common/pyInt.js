'use strict'

/**
 * Python's int(): truncation toward zero.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's py.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

const pyInt = Math.trunc

export default pyInt
