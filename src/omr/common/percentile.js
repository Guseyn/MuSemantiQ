'use strict'

/**
 * np.percentile(values, q) for any array of numbers.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's py.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import percentileSorted from '#msq/omr/common/percentileSorted.js'

export default function percentile (values, q) {
  const sorted = Float64Array.from(values).sort()
  return percentileSorted(sorted, q)
}
