'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's py.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function gcd (a, b) {
  let x = Math.abs(a)
  let y = Math.abs(b)
  while (y) {
    [ x, y ] = [ y, x % y ]
  }
  return x || 1
}
