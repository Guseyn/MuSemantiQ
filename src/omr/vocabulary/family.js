'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's vocab.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function family (cls) {
  return cls.split('_')[0]
}
