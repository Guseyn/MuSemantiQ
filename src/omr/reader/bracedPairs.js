'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function bracedPairs (L, sy, braces) {
  const out = new Set()
  for (const s of braces) {
    const cov = []
    sy.staves.forEach((k, i) => {
      const st = L.staves[k]
      if (s.box[1] - st.sp <= st.mid && st.mid <= s.box[3] + st.sp) {
        cov.push(i)
      }
    })
    if (cov.length === 2 && cov[1] === cov[0] + 1) {
      out.add(cov[0])
    }
  }
  return out
}
