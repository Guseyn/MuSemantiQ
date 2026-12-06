'use strict'

/**
 * The detections without the fingering digits.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's fingerings.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import fingeringDigits from '#msq/omr/detector/fingeringDigits.js'

export default function dropFingerings (dets) {
  const drop = fingeringDigits(dets)
  return dets.filter((_, i) => !drop.has(i))
}
