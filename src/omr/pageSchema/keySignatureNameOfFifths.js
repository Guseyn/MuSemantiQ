'use strict'

/**
 * The MSQ key signature for a number of fifths (sharps positive, flats
 * negative), as the page schema names it: `'g major|e minor'`.
 *
 * When the key goes back to no accidentals from another key, the page shows
 * naturals for the old one, and MSQ writes that as `<old key> to c major`.
 */

import KEY_SIGNATURE_NAMES from '#msq/language/parser/scenarios/static-objects/keySignatureNames.js'

const MAJOR_KEYS = {
  0: 'c major',
  1: 'g major',
  2: 'd major',
  3: 'a major',
  4: 'e major',
  5: 'b major',
  6: 'f sharp major',
  7: 'c sharp major',
  '-1': 'f major',
  '-2': 'b flat major',
  '-3': 'e flat major',
  '-4': 'a flat major',
  '-5': 'd flat major',
  '-6': 'g flat major',
  '-7': 'c flat major'
}

export default function keySignatureNameOfFifths (fifths, previousFifths = 0) {
  const major = MAJOR_KEYS[fifths]
  if (major === undefined) {
    return null
  }
  const written = fifths === 0 && previousFifths !== 0 && MAJOR_KEYS[previousFifths]
    ? `${MAJOR_KEYS[previousFifths]} to c major`
    : major
  return KEY_SIGNATURE_NAMES.find((name) => name.split('|')[0] === written) || null
}
