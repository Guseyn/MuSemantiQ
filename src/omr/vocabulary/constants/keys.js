'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's vocab.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

const KEYS = [ ...Array.from({ length: 15 }, (_, i) => i - 7), null ]

export default KEYS
