'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's image.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function sinc (x) {
  if (x === 0) {
    return 1
  }
  const y = x * Math.PI
  return Math.sin(y) / y
}
