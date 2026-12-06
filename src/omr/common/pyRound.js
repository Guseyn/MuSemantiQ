'use strict'

/**
 * Python's round(): halves go to the even neighbour.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's py.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function pyRound (x) {
  const r = Math.round(x)
  return Math.abs(x % 1) === 0.5 ? 2 * Math.round(x / 2) : r
}
