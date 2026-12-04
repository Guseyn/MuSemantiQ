'use strict'

/**
 * The detector's articulation and ornament classes, by the name a reading
 * gives them.
 */
const MARK_NAMES = {
  artic_stacc: 'staccato',
  artic_stacciss: 'staccatissimo',
  artic_acc: 'accent',
  'artic_acc-soft': 'softAccent',
  artic_marc: 'strongAccent',
  artic_ten: 'tenuto',
  artic_upbow: 'upBow',
  artic_dnbow: 'downBow',
  artic_harm: 'harmonic',
  artic_open: 'openString',
  artic_stop: 'stopped',
  artic_snap: 'snapPizzicato',
  fermata: 'fermata',
  trill: 'trill',
  mordent: 'mordent',
  breath: 'breath',
  caesura: 'caesura'
}

export default MARK_NAMES
