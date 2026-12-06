'use strict'

/**
 * numpy's lerp, as np.percentile uses it (exact at both ends).
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's py.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function lerp (a, b, t) {
  const diff = b - a
  return t >= 0.5 ? b - diff * (1 - t) : a + diff * t
}
