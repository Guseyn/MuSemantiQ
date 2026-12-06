'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's revise.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import Fraction from '#msq/omr/common/Fraction.js'

export default function barLen (time) {
  const m = /^(\d+)\/(\d+)$/.exec(String(time))
  if (!m || Number(m[2]) === 0) {
    return null
  }
  return new Fraction(4 * Number(m[1]), Number(m[2]))
}
