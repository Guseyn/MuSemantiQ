'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's read.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

const TOKEN_KEYS = [
  'fam',
  'cls_ids',
  'cls_p',
  'p',
  'geo',
  'staffpos',
  'nstaves',
  'sys',
  'col',
  'pos_v',
  'pos_p',
  'dots_p',
  'voice_p',
  'grace_p',
  'stem_p',
]

export default TOKEN_KEYS
