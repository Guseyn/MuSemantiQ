'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's features.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import N_VOICE from '#msq/omr/vocabulary/constants/nVoice.js'

const VOICE_FOLD = Object.fromEntries(
  Array.from({ length: 8 }, (_, i) => [
    String(i + 1),
    Math.min(N_VOICE, i + 1) - 1,
  ])
)

export default VOICE_FOLD
