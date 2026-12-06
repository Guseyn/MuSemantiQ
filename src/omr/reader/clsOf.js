'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

const clsOf = (rd, si) => rd.tok.get(si).cls.v

export default clsOf
