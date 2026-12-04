'use strict'

/**
 * np.median: the mean of the two middle values on an even count.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's py.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function median (values) {
  const s = Float64Array.from(values).sort()
  const n = s.length
  if (n === 0) {
    return Number.NaN
  }
  return n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2
}
