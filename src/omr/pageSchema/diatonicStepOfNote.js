'use strict'

/**
 * A note's diatonic step number, `octave * 7 + step`: two notes a line or a
 * space apart on the stave differ by one.
 */
const STEPS = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 }

export default function diatonicStepOfNote ({ step, octave }) {
  return octave * 7 + STEPS[step]
}
