'use strict'

/**
 * Per column xa..xb-1: mean of mask rows ya..yb-1 (numpy slice mean).
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's ink.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function columnMeans (mask, ya, yb, xa, xb) {
  const { data, width: W } = mask
  const out = new Float64Array(Math.max(0, xb - xa))
  const rows = yb - ya
  for (let y = ya; y < yb; y++) {
    for (let x = xa; x < xb; x++) {
      out[x - xa] += data[y * W + x]
    }
  }
  for (let i = 0; i < out.length; i++) {
    out[i] = rows > 0 ? out[i] / rows : Number.NaN
  }
  return out
}
