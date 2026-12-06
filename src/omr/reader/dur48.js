'use strict'

/**
 * ------------------------------------------------------------------ rhythm
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import duration from '#msq/omr/reader/duration.js'

export default function dur48 (e, t) {
  const d = duration(e.typ, e.dots, t).mul(48)
  return d.d === 1 ? d.n : null
}
