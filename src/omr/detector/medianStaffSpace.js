'use strict'

/**
 * The page's staff space from its detections: measure boxes are four tall.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's fingerings.js (staffSpace there),
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function medianStaffSpace (dets) {
  const hs = dets
    .filter((d) => d.cls === 'measure' && d.conf >= 0.5)
    .map((d) => d.xyxy[3] - d.xyxy[1])
    .sort((a, b) => a - b)
  if (hs.length) {
    return hs[hs.length >> 1] / 4
  }
  const heads = dets
    .filter((d) => d.cls.startsWith('note_') && d.conf >= 0.5)
    .map((d) => d.xyxy[3] - d.xyxy[1])
    .sort((a, b) => a - b)
  return heads.length ? heads[heads.length >> 1] : 10
}
