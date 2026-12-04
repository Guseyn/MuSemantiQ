'use strict'

/**
 * Staff space from confident measure boxes (four staff spaces tall).
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's detect.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function measureSpace (dets) {
  const hs = dets
    .filter((d) => d.cls === 'measure' && d.conf >= 0.5)
    .map((d) => d.xyxy[3] - d.xyxy[1])
    .sort((a, b) => a - b)
  return hs.length ? hs[hs.length >> 1] / 4 : 0
}
