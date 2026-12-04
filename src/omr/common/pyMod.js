'use strict'

/**
 * Python's a % b (sign of the divisor).
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's py.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

const pyMod = (a, b) => ((a % b) + b) % b

export default pyMod
