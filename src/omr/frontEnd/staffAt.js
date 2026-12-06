'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's staves.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function staffAt (ys, top, sp, tol) {
  const members = [ top ]
  for (let k = 1; k < 5; k++) {
    const target = ys[top] + k * sp
    let m = -1
    let best = Number.POSITIVE_INFINITY
    for (let i = top + 1; i < ys.length; i++) {
      const off = Math.abs(ys[i] - target)
      if (off < best) {
        best = off
        m = i
      }
    }
    if (m < 0 || best > tol * sp) {
      return null
    }
    members.push(m)
  }
  return new Set(members).size === 5 ? members : null
}
