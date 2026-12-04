'use strict'

/**
 * One reading of a page. Returns { layout, tok } with tok a Map
 * symbol index → readings.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's read.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import build from '#msq/omr/frontEnd/build.js'
import pageArrays from '#msq/omr/evidence/pageArrays.js'
import readToken from '#msq/omr/evidence/readToken.js'
import windowFeeds from '#msq/omr/evidence/windowFeeds.js'

export default async function read (
  dets,
  width,
  height,
  models,
  meta,
  { gray = null, cuts = null } = {}
) {
  const L = build(dets, width, height, { gray, cuts, linksModel: meta.links })
  const a = pageArrays(L)
  const nSys = L.systems.length
  const tok = new Map()
  for (let s = 0; s < nSys; s++) {
    let lo = Math.max(0, s - 1)
    let hi = Math.min(nSys - 1, s + 1)
    let sel = []
    for (let t = 0; t < a.n; t++) {
      if (a.sys[t] >= lo && a.sys[t] <= hi) {
        sel.push(t)
      }
    }
    if (sel.length > meta.maxTokens) {
      lo = hi = s
      sel = sel.filter((t) => a.sys[t] === s)
    }
    const chunks = []
    for (let i = 0; i < sel.length; i += meta.maxTokens) {
      chunks.push(sel.slice(i, i + meta.maxTokens))
    }
    for (const chunk of chunks) {
      const out = await models.evidence(windowFeeds(a, chunk, lo))
      chunk.forEach((t, j) => {
        if (a.sys[t] !== s) {
          return
        }
        const si = a.sym[t]
        tok.set(si, readToken(out, j, L.syms[si].cls, meta))
      })
    }
  }
  return { layout: L, tok }
}
