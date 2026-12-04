'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import MID_LINE from '#msq/omr/reader/constants/midLine.js'

export default function clefOfCls (cls) {
  const name = cls.slice('clef_'.length)
  if (name in MID_LINE) {
    return name
  }
  return name === 'perc' ? 'perc' : 'other'
}
