'use strict'

/**
 * 3×3 local maxima of the objectness over `thresh`, best first (≤ K).
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's detect.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import sigmoid from '#msq/omr/detector/sigmoid.js'

export default function peaks (obj, h, w, K, thresh) {
  const hm = new Float32Array(h * w)
  for (let i = 0; i < hm.length; i++) {
    hm[i] = sigmoid(obj[i])
  }
  const cand = []
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = hm[y * w + x]
      if (v <= thresh) {
        continue
      }
      let isMax = true
      for (let dy = -1; dy <= 1 && isMax; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const yy = y + dy
          const xx = x + dx
          if (yy >= 0 && yy < h && xx >= 0 && xx < w && hm[yy * w + xx] > v) {
            isMax = false
            break
          }
        }
      }
      if (isMax) {
        cand.push({ idx: y * w + x, score: v })
      }
    }
  }
  cand.sort((a, b) => b.score - a.score || a.idx - b.idx)
  return cand.slice(0, K)
}
