'use strict'

/**
 * copisteria's threshold (deliberately "not quite Otsu", see staves.py).
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's staves.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function otsu (gray) {
  const hist = new Float64Array(256)
  for (let i = 0; i < gray.length; i++) {
    hist[gray[i]]++
  }
  const total = gray.length
  const w0 = new Float64Array(256)
  const s0 = new Float64Array(256)
  let cw = 0
  let cs = 0
  for (let v = 0; v < 256; v++) {
    cw += hist[v]
    cs += hist[v] * v
    w0[v] = cw
    s0[v] = cs
  }
  // suffix sums of hist * level, from each level up
  const s1 = new Float64Array(257)
  for (let v = 255; v >= 0; v--) {
    s1[v] = s1[v + 1] + hist[v] * v
  }
  let best = 0
  let bestValue = Number.NEGATIVE_INFINITY
  for (let t = 0; t < 255; t++) {
    const w1t = total - w0[t]
    const m0 = s0[t] / Math.max(w0[t], 1)
    const m1 = s1[t + 1] / Math.max(total - w0[t + 1], 1)
    const between = w0[t] * w1t * (m0 - m1) ** 2
    if (between > bestValue) {
      bestValue = between
      best = t
    }
  }
  return best
}
