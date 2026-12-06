'use strict'

/**
 * np.percentile(values, q) with linear interpolation, on a sorted array.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's py.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import lerp from '#msq/omr/common/lerp.js'

export default function percentileSorted (sorted, q) {
  const n = sorted.length
  if (n === 0) {
    return Number.NaN
  }
  const pos = ((n - 1) * q) / 100
  const lo = Math.floor(pos)
  const hi = Math.min(n - 1, lo + 1)
  return lerp(sorted[lo], sorted[hi], pos - lo)
}
