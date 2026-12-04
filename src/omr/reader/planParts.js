'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import clsOf from '#msq/omr/reader/clsOf.js'
import real from '#msq/omr/reader/real.js'
import tmplOf from '#msq/omr/reader/tmplOf.js'

export default function planParts (rd) {
  const L = rd.layout
  if (!L.systems.length) {
    return []
  }
  const tmpl = tmplOf(L)
  const K = tmpl.staves.length
  const taken = new Array(K).fill(false)
  const plans = []
  L.syms.forEach((s, si) => {
    if (!(real(rd, si) && clsOf(rd, si) === 'grpSym_brace')) {
      return
    }
    const cov = []
    tmpl.staves.forEach((k, p) => {
      const st = L.staves[k]
      if (s.box[1] - st.sp <= st.mid && st.mid <= s.box[3] + st.sp) {
        cov.push(p)
      }
    })
    if (
      cov.length === 2 &&
      cov[1] === cov[0] + 1 &&
      !cov.some((p) => taken[p])
    ) {
      for (const p of cov) {
        taken[p] = true
      }
      plans.push({ staves: cov })
    }
  })
  for (let p = 0; p < K; p++) {
    if (!taken[p]) {
      plans.push({ staves: [ p ] })
    }
  }
  return plans.sort((a, b) => a.staves[0] - b.staves[0])
}
