'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import REAL from '#msq/omr/reader/constants/real.js'

const real = (rd, si) => {
  const r = rd.tok.get(si)
  return r !== undefined && r.real.p >= REAL
}

export default real
