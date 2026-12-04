'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's ink.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

const reflect = (i, n) => {
  let k = i
  while (k < 0 || k >= n) {
    k = k < 0 ? -k - 1 : 2 * n - k - 1
  }
  return k
}

export default reflect
