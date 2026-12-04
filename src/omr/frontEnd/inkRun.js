'use strict'

/**
 * Share of the rows y0..y1 with ink within `reach` px of column x.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's ink.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import pyRound from '#msq/omr/common/pyRound.js'

export default function inkRun (mask, x, y0, y1, reach = 2) {
  const { data, width: W, height: H } = mask
  const a = Math.max(0, Math.trunc(pyRound(y0)))
  const b = Math.min(H, Math.trunc(pyRound(y1)))
  const xa = Math.max(0, Math.trunc(pyRound(x)) - reach)
  const xb = Math.min(W, Math.trunc(pyRound(x)) + reach + 1)
  if (b - a < 2 || xb <= xa) {
    return b - a < 2 ? 1 : 0
  }
  let hits = 0
  for (let y = a; y < b; y++) {
    for (let xx = xa; xx < xb; xx++) {
      if (data[y * W + xx]) {
        hits++
        break
      }
    }
  }
  return hits / (b - a)
}
