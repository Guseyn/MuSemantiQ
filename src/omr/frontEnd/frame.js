'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's ink.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import sheetEdges from '#msq/omr/frontEnd/sheetEdges.js'

export default function frame (mask) {
  const { data, width: W, height: H } = mask
  let [ x0, y0, x1, y1 ] = [ 0, 0, W, H ]
  for (let pass = 0; pass < 2; pass++) {
    const cols = new Float64Array(W)
    for (let y = y0; y < y1; y++) {
      for (let x = 0; x < W; x++) {
        cols[x] += data[y * W + x]
      }
    }
    const rows = new Float64Array(H)
    for (let y = 0; y < H; y++) {
      let s = 0
      for (let x = x0; x < x1; x++) {
        s += data[y * W + x]
      }
      rows[y] = 1 - s / Math.max(1, x1 - x0)
    }
    for (let x = 0; x < W; x++) {
      cols[x] = 1 - cols[x] / Math.max(1, y1 - y0)
    }
    [ x0, x1 ] = sheetEdges(cols);
    [ y0, y1 ] = sheetEdges(rows)
  }
  return [ x0, y0, x1, y1 ]
}
