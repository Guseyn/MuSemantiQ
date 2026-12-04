'use strict'

/**
 * MSQ clefs, by the clef a reading names (`G2`, `F4`, …).
 *
 * `near` says that MSQ has no such clef and a near one is written instead. As
 * every note is written with its own octave, only the look of the stave changes,
 * never a pitch; the mapper says so in a comment.
 */
const CLEF_NAMES = {
  G2: { name: 'treble' },
  F4: { name: 'bass' },
  C3: { name: 'alto' },
  C4: { name: 'tenor' },
  C1: { name: 'soprano' },
  C2: { name: 'mezzoSoprano' },
  F3: { name: 'baritone' },
  C5: { name: 'baritone' },
  G2_8a: { name: 'octaveEightUp' },
  G2_8b: { name: 'octaveEightDown' },
  G2_15a: { name: 'octaveFifteenUp' },
  G2_15b: { name: 'octaveFifteenDown' },
  F4_8a: { name: 'bass', near: true },
  F4_8b: { name: 'bass', near: true },
  F4_15a: { name: 'bass', near: true },
  F4_15b: { name: 'bass', near: true },
  F5: { name: 'bass', near: true },
  G1: { name: 'treble', near: true },
  perc: { name: 'treble', near: true },
  TAB5: { name: 'treble', near: true }
}

export default CLEF_NAMES
