'use strict'

/**
 * attr_dist over a vocabulary → a probability vector folded into `size` slots.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's features.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function dist (d, fold, size) {
  const out = new Array(size).fill(0)
  if (!d) {
    return out
  }
  for (const [ k, v ] of Object.entries(d)) {
    const slot = fold[k]
    if (slot !== undefined) {
      out[slot] += Number(v)
    }
  }
  const s = out.reduce((a, b) => a + b, 0)
  return s > 0 ? out.map((x) => x / s) : out
}
