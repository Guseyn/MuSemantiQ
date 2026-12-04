'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's ink.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import percentile from '#msq/omr/common/percentile.js'
import percentileU8 from '#msq/omr/common/percentileU8.js'

export default function pct (img, q) {
  return img.data instanceof Uint8Array
    ? percentileU8(img.data, q)
    : percentile(img.data, q)
}
