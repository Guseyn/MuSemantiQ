'use strict'

/**
 * ------------------------------------------------------------------ bar lengths
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import Fraction from '#msq/omr/common/Fraction.js'

export default function timeLen (time) {
  if (time === 'other' || !String(time).includes('/')) {
    return new Fraction(4)
  }
  const [ b, t ] = time.split('/').map(Number)
  return new Fraction(b * 4, t)
}
