'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

const OCTAVE = {
  octave_8a: [ 1, 'down', 8 ],
  octave_8b: [ -1, 'up', 8 ],
  octave_15a: [ 2, 'down', 15 ],
  octave_15b: [ -2, 'up', 15 ],
}

export default OCTAVE
