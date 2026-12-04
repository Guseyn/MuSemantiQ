'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import maxBy from '#msq/omr/common/maxBy.js'

const tmplOf = (L) => maxBy(L.systems, (sy) => sy.staves.length)

export default tmplOf
