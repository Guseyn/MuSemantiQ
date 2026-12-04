'use strict'

/**
 * The page at the model's scale: float [1, 1, H, W] with H, W padded to a
 * multiple of 32 with white (1.0). Returns { data, dims, scale }.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's detect.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import pyRound from '#msq/omr/common/pyRound.js'
import resizeGrayLanczos from '#msq/omr/detector/resizeGrayLanczos.js'

export default function prepare (gray, width, height, imgsz) {
  const s = imgsz / Math.max(width, height)
  const w2 = Math.max(32, pyRound(width * s))
  const h2 = Math.max(32, pyRound(height * s))
  const small = resizeGrayLanczos(gray, width, height, w2, h2)
  const H = Math.ceil(h2 / 32) * 32
  const W = Math.ceil(w2 / 32) * 32
  const data = new Float32Array(H * W).fill(1)
  for (let y = 0; y < h2; y++) {
    for (let x = 0; x < w2; x++) {
      data[y * W + x] = small[y * w2 + x] / 255
    }
  }
  return { data, dims: [ 1, 1, H, W ], scale: s }
}
