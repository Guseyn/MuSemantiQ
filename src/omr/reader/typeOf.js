'use strict'

/**
 * The note type a class names ("note_eighth" → "eighth"), quarter otherwise.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's durations.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import TYPE_QUARTERS from '#msq/omr/vocabulary/constants/typeQuarters.js'

export default function typeOf (cls) {
  const at = cls.indexOf('_')
  const t = at >= 0 ? cls.slice(at + 1) : 'quarter'
  return t in TYPE_QUARTERS ? t : 'quarter'
}
