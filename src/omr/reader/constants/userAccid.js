'use strict'

/**
 * an alteration set by hand (this app's editor) → the glyph it stands for
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

const USER_ACCID = {
  1: 'sharp',
  '-1': 'flat',
  0: 'natural',
  2: 'dsharp',
  '-2': 'dflat',
}

export default USER_ACCID
