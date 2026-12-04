'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import CLS_ID from '#msq/omr/vocabulary/constants/clsId.js'
import Sym from '#msq/omr/frontEnd/Sym.js'

export default function syntheticBar (i, box) {
  return new Sym({
    i,
    cls: 'measure',
    post: new Map([ [ CLS_ID.measure, 1.0 ] ]),
    p: 0,
    n: 0,
    box,
    synthetic: true,
  })
}
