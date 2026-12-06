'use strict'

/**
 * torchvision's batched_nms: per class, best first; kept indices by score.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's detect.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import boxOverlap from '#msq/omr/detector/boxOverlap.js'

export default function batchedNms (boxes, scores, classes, threshold) {
  const order = [ ...scores.keys() ].sort(
    (a, b) => scores[b] - scores[a] || a - b
  )
  const keep = []
  const removed = new Uint8Array(scores.length)
  for (let i = 0; i < order.length; i++) {
    const a = order[i]
    if (removed[a]) {
      continue
    }
    keep.push(a)
    for (let j = i + 1; j < order.length; j++) {
      const b = order[j]
      if (
        !removed[b] &&
        classes[b] === classes[a] &&
        boxOverlap(boxes[a], boxes[b]) > threshold
      ) {
        removed[b] = 1
      }
    }
  }
  return keep
}
