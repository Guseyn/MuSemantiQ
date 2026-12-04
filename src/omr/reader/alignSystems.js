'use strict'

/**
 * Per system: place (in the fullest system) → staff.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import ALIGN_BRACE from '#msq/omr/reader/constants/alignBrace.js'
import ALIGN_CLEF from '#msq/omr/reader/constants/alignClef.js'
import ALIGN_SHIFT from '#msq/omr/reader/constants/alignShift.js'
import bracedPairs from '#msq/omr/reader/bracedPairs.js'
import clsOf from '#msq/omr/reader/clsOf.js'
import openingClef from '#msq/omr/reader/openingClef.js'
import real from '#msq/omr/reader/real.js'
import tmplOf from '#msq/omr/reader/tmplOf.js'

export default function alignSystems (rd, plans) {
  const L = rd.layout
  if (!L.systems.length) {
    return []
  }
  const tmpl = tmplOf(L)
  const K = tmpl.staves.length
  const pair = new Set(
    plans.filter((pl) => pl.staves.length === 2).map((pl) => pl.staves[0])
  )
  const braces = L.syms.filter(
    (s) => real(rd, s.i) && clsOf(rd, s.i) === 'grpSym_brace'
  )
  const tClef = tmpl.staves.map((k) => openingClef(rd, k))
  const out = []
  for (const sy of L.systems) {
    const n = sy.staves.length
    const identity = new Map(sy.staves.map((k, p) => [ p, k ]))
    if (n === K) {
      out.push(identity)
      continue
    }
    const own = bracedPairs(L, sy, braces)
    if (own.size && !pair.size) {
      out.push(identity)
      continue
    }
    const clefs = sy.staves.map((k) => openingClef(rd, k))
    const unary = (i, p) => {
      let v = -ALIGN_SHIFT * Math.abs(p - i)
      if (clefs[i] && tClef[p]) {
        v += clefs[i] === tClef[p] ? ALIGN_CLEF : -ALIGN_CLEF
      }
      return v
    }
    const link = (i, q, p) => {
      let v = 0
      if (own.has(i - 1) && p !== q + 1) {
        v -= ALIGN_BRACE
      } else if (own.has(i - 1) && pair.has(q)) {
        v += ALIGN_BRACE
      }
      if (pair.has(q) && p !== q + 1) {
        v -= ALIGN_BRACE
      }
      if (pair.has(p - 1) && q !== p - 1) {
        v -= ALIGN_BRACE
      }
      return v
    }
    const best = Array.from({ length: n }, () =>
      new Array(K).fill(Number.NEGATIVE_INFINITY)
    )
    const back = Array.from({ length: n }, () => new Array(K).fill(-1))
    for (let p = 0; p < K - n + 1; p++) {
      best[0][p] = unary(0, p) - (pair.has(p - 1) ? ALIGN_BRACE : 0)
    }
    for (let i = 1; i < n; i++) {
      for (let p = i; p < K - n + i + 1; p++) {
        for (let q = i - 1; q < p; q++) {
          const v = best[i - 1][q] + link(i, q, p)
          if (v > best[i][p]) {
            best[i][p] = v
            back[i][p] = q
          }
        }
        best[i][p] += unary(i, p)
      }
    }
    let p = n - 1
    for (let c = n; c < K; c++) {
      const score = (x) => best[n - 1][x] - (pair.has(x) ? ALIGN_BRACE : 0)
      if (score(c) > score(p)) {
        p = c
      }
    }
    const places = [ p ]
    for (let i = n - 1; i > 0; i--) {
      p = back[i][p]
      places.push(p)
    }
    places.reverse()
    out.push(new Map(places.map((pl, i) => [ pl, sy.staves[i] ])))
  }
  return out
}
