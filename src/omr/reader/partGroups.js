'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import clsOf from '#msq/omr/reader/clsOf.js'
import real from '#msq/omr/reader/real.js'
import tmplOf from '#msq/omr/reader/tmplOf.js'

export default function partGroups (rd, plans) {
  const L = rd.layout
  if (!L.systems.length || plans.length < 2) {
    return []
  }
  const tmpl = tmplOf(L)
  const partOf = new Map()
  plans.forEach((pl, n) => {
    for (const p of pl.staves) {
      partOf.set(p, n)
    }
  })
  const out = []
  for (const s of L.syms) {
    if (
      !real(rd, s.i) ||
      ![ 'grpSym_bracket', 'grpSym_brace' ].includes(clsOf(rd, s.i))
    ) {
      continue
    }
    const cov = new Set()
    tmpl.staves.forEach((k, p) => {
      const st = L.staves[k]
      if (
        partOf.has(p) &&
        s.box[1] - st.sp <= st.mid &&
        st.mid <= s.box[3] + st.sp
      ) {
        cov.add(partOf.get(p))
      }
    })
    const c = [ ...cov ].sort((a, b) => a - b)
    if (
      c.length >= 2 &&
      !out.some(([ a, b ]) => a === c[0] && b === c[c.length - 1])
    ) {
      out.push([
        c[0],
        c[c.length - 1],
        s.cls.endsWith('bracket') ? 'bracket' : 'brace',
      ])
    }
  }
  return out
}
