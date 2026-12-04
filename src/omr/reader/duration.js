'use strict'

/**
 * The note value of a type with dots under a tuplet ratio ("3/2"…).
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's durations.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import Fraction from '#msq/omr/common/Fraction.js'
import TYPE_QUARTERS from '#msq/omr/vocabulary/constants/typeQuarters.js'

export default function duration (typ, dots, tup) {
  let d = TYPE_QUARTERS[typ] ?? new Fraction(1)
  d = d.mul(new Fraction(2).sub(new Fraction(1, 2 ** dots)))
  if (tup !== 'none' && tup !== 'other') {
    const [ a, n ] = tup.split('/').map(Number)
    d = d.mul(n).div(a)
  }
  return d
}
