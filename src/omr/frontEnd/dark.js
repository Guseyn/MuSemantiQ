'use strict'

/**
 * Darker than 35 % of the way from the paper (median) to the ink (1st pct).
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's ink.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import pct from '#msq/omr/frontEnd/pct.js'

export default function dark (img) {
  const paper = pct(img, 50)
  const ink = pct(img, 1)
  const thr = paper - 0.35 * Math.max(1, paper - ink)
  const out = new Uint8Array(img.data.length)
  for (let i = 0; i < out.length; i++) {
    out[i] = img.data[i] < thr ? 1 : 0
  }
  return { data: out, width: img.width, height: img.height }
}
