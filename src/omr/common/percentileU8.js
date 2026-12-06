'use strict'

/**
 * np.percentile over a uint8 array, via its histogram (exact, no sort).
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's py.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import lerp from '#msq/omr/common/lerp.js'

export default function percentileU8 (values, q) {
  const hist = new Float64Array(256)
  for (let i = 0; i < values.length; i++) {
    hist[values[i]]++
  }
  const n = values.length
  const pos = ((n - 1) * q) / 100
  const lo = Math.floor(pos)
  const at = (k) => {
    let c = 0
    for (let v = 0; v < 256; v++) {
      c += hist[v]
      if (c > k) {
        return v
      }
    }
    return 255
  }
  const a = at(lo)
  const b = at(Math.min(n - 1, lo + 1))
  return lerp(a, b, pos - lo)
}
