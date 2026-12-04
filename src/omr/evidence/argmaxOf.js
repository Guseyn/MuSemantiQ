'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's read.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function argmaxOf (z) {
  let best = 0
  for (let i = 1; i < z.length; i++) {
    if (z[i] > z[best]) {
      best = i
    }
  }
  return best
}
