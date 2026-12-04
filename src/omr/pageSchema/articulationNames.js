'use strict'

/**
 * MSQ articulations, by the mark a reading names. The marks that are not here
 * (`softAccent`, `openString`) have no MSQ form; breaths and caesuras become a
 * breath mark before the next unit instead.
 */
const ARTICULATION_NAMES = {
  staccato: 'staccato',
  staccatissimo: 'spiccato',
  accent: 'accent',
  strongAccent: 'marcato',
  tenuto: 'tenuto',
  upBow: 'upBow',
  downBow: 'downBow',
  harmonic: 'naturalHarmonic',
  snapPizzicato: 'snapPizzicato',
  stopped: 'leftHandPizzicato',
  fermata: 'fermata',
  trill: 'trill',
  mordent: 'mordent'
}

export default ARTICULATION_NAMES
