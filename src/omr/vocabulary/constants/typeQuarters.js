'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's vocab.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import Fraction from '#msq/omr/common/Fraction.js'

const TYPE_QUARTERS = {
  long: new Fraction(16),
  breve: new Fraction(8),
  whole: new Fraction(4),
  half: new Fraction(2),
  quarter: new Fraction(1),
  eighth: new Fraction(1, 2),
  '16th': new Fraction(1, 4),
  '32nd': new Fraction(1, 8),
  '64th': new Fraction(1, 16),
  '128th': new Fraction(1, 32),
  256: new Fraction(1, 64),
  512: new Fraction(1, 128),
}

export default TYPE_QUARTERS
