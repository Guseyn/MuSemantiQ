'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's detect.js (iou there),
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function boxOverlap (a, b) {
  const iw = Math.min(a[2], b[2]) - Math.max(a[0], b[0])
  const ih = Math.min(a[3], b[3]) - Math.max(a[1], b[1])
  if (iw <= 0 || ih <= 0) {
    return 0
  }
  const inter = iw * ih
  return (
    inter /
    ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter)
  )
}
