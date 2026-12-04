'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's links.js (prob there),
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function linkProbability (w, f) {
  let z = 0
  for (let i = 0; i < w.length; i++) {
    z += w[i] * f[i]
  }
  return 1 / (1 + Math.exp(-z))
}
