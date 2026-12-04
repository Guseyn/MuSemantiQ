'use strict'

/**
 * The note on the middle line of the stave for each clef a reading names, as
 * a diatonic step number (`octave * 7 + step`), so that a note's height on the
 * stave can be told without drawing it.
 */
const STEPS = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 }
const at = (step, octave) => octave * 7 + STEPS[step]

const CLEF_MIDDLE_LINES = {
  G2: at('B', 4),
  G1: at('D', 5),
  F4: at('D', 3),
  F3: at('F', 3),
  F5: at('B', 2),
  C1: at('G', 4),
  C2: at('E', 4),
  C3: at('C', 4),
  C4: at('A', 3),
  C5: at('F', 3),
  G2_8a: at('B', 5),
  G2_8b: at('B', 3),
  G2_15a: at('B', 6),
  G2_15b: at('B', 2),
  F4_8a: at('D', 4),
  F4_8b: at('D', 2),
  F4_15a: at('D', 5),
  F4_15b: at('D', 1)
}

export default CLEF_MIDDLE_LINES
