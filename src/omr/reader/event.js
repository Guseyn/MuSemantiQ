'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import Fraction from '#msq/omr/common/Fraction.js'

export default function event (fields) {
  return {
    x: 0,
    kind: 'note',
    typ: 'quarter',
    dots: 0,
    voice: 1,
    chord: false,
    grace: 'none',
    tup: 'none',
    tupUser: false, // this app: the tuplet set by hand (kept as it is)
    step: 'C',
    octave: 4,
    alter: 0,
    tie: false,
    tieStop: false,
    tieId: '', // this app: the id of the tie it starts
    unpitched: false,
    marks: [],
    dur: new Fraction(1),
    si: -1,
    tupletMark: '',
    accidental: '',
    stem: '',
    beams: [],
    slurs: [],
    arpeggiate: false,
    pre: [],
    post: [],
    copied: false,
    onset: null,
    onsetP: 0,
    dist: null,
    ...fields,
  }
}
