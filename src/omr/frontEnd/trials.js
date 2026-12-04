'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's staves.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import median from '#msq/omr/common/median.js'

export default function * trials (ys) {
  const diffs = []
  for (let i = 1; i < ys.length; i++) {
    diffs.push(ys[i] - ys[i - 1])
  }
  const typical = median(diffs)
  for (let i = 0; i < ys.length; i++) {
    for (let j = i + 1; j < Math.min(i + 9, ys.length); j++) {
      for (let k = 1; k < 5; k++) {
        const sp = (ys[j] - ys[i]) / k
        if (sp >= 0.6 * typical && sp <= 1.5 * typical) {
          yield [ i, sp ]
        }
      }
    }
  }
}
