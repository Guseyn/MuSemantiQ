'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import aligned from '#msq/omr/frontEnd/aligned.js'
import argmax from '#msq/omr/common/argmax.js'
import braced from '#msq/omr/frontEnd/braced.js'
import cmpTuple from '#msq/omr/common/cmpTuple.js'
import decodeLinks from '#msq/omr/frontEnd/decodeLinks.js'
import INK_LINK from '#msq/omr/frontEnd/constants/inkLink.js'
import INK_SPLIT from '#msq/omr/frontEnd/constants/inkSplit.js'
import inkLinks from '#msq/omr/frontEnd/inkLinks.js'
import jointBars from '#msq/omr/frontEnd/jointBars.js'
import linkProbability from '#msq/omr/frontEnd/linkProbability.js'
import openingLine from '#msq/omr/frontEnd/openingLine.js'
import pairFeatures from '#msq/omr/frontEnd/pairFeatures.js'
import paleLine from '#msq/omr/frontEnd/paleLine.js'
import percentileU8 from '#msq/omr/common/percentileU8.js'
import reconcile from '#msq/omr/frontEnd/reconcile.js'
import segment from '#msq/omr/frontEnd/segment.js'
import upperMedian from '#msq/omr/common/upperMedian.js'

export default function buildSystems (syms, staves, mask, ink, levels, linksModel, forced) {
  let decided = null
  if (linksModel && staves.length > 1) {
    const gaps = []
    for (let k = 0; k + 1 < staves.length; k++) {
      gaps.push((staves[k + 1].y0 - staves[k].y1) / staves[k].sp)
    }
    const gm = upperMedian(gaps)
    const ps = []
    for (let k = 1; k < staves.length; k++) {
      const a = staves[k - 1]
      const b = staves[k]
      ps.push(
        linkProbability(
          linksModel.w,
          pairFeatures(
            syms,
            a,
            b,
            gm,
            staves.length,
            braced(syms, a, b),
            aligned(syms, a, b)
          )
        )
      )
    }
    decided = decodeLinks(ps)
  }
  if (mask && staves.length > 1 && !linksModel) {
    decided = []
    for (let k = 1; k < staves.length; k++) {
      decided.push(
        braced(syms, staves[k - 1], staves[k]) ||
          aligned(syms, staves[k - 1], staves[k])
      )
    }
  }
  if (mask && staves.length > 1) {
    const pageLeft = Math.min(...staves.map((st) => st.x0))
    let tone = null
    for (let k = 1; k < staves.length; k++) {
      const a = staves[k - 1]
      const b = staves[k]
      const [ left, bars ] = inkLinks(mask, syms, a, b, pageLeft)
      let line = 0
      if (left < INK_LINK && bars < 0.5) {
        line = openingLine(mask, a, b, pageLeft)
        if (line < INK_LINK && levels) {
          tone ??= [
            percentileU8(levels.data, 50),
            percentileU8(levels.data, 1),
          ]
          line = Math.max(
            line,
            paleLine(levels, tone[0], tone[1], a, b, pageLeft)
          )
        }
      }
      if (left >= INK_LINK || line >= INK_LINK || bars >= 0.5) {
        decided[k - 1] = true
      } else if (left < INK_SPLIT && bars < 0.1) {
        decided[k - 1] = false
      } else if (braced(syms, a, b)) {
        decided[k - 1] = true
      }
    }
  }
  const systems = []
  staves.forEach((st, k) => {
    let linked
    if (k === 0) {
      linked = false
    } else if (linksModel || mask) {
      linked = decided[k - 1]
    } else {
      linked =
        braced(syms, staves[k - 1], st) || aligned(syms, staves[k - 1], st)
    }
    if (linked) {
      systems[systems.length - 1].staves.push(k)
    } else {
      systems.push({ staves: [ k ], columns: [] })
    }
  })
  systems.forEach((sy, n) => {
    sy.staves.forEach((k, pos) => {
      staves[k].system = n
      staves[k].pos = pos
    })
    const refKey = (k) => [
      staves[k].bars.filter((i) => !syms[i].synthetic).length,
      -staves[k].bars.filter((i) => syms[i].synthetic).length,
    ]
    let ref = sy.staves[0]
    for (const k of sy.staves.slice(1)) {
      if (cmpTuple(refKey(k), refKey(ref)) > 0) {
        ref = k
      }
    }
    if (ink) {
      segment(syms, staves, sy, mask, forced)
    } else if (mask && sy.staves.length > 1) {
      jointBars(syms, staves, sy, mask)
    } else {
      reconcile(syms, staves, sy, ref)
    }
    const rb = staves[ref].bars.map((i) => syms[i].box)
    sy.columns = sy.staves.map((k) =>
      staves[k].bars.map((i) => {
        const b = syms[i].box
        return argmax(
          rb.length,
          (j) => Math.min(b[2], rb[j][2]) - Math.max(b[0], rb[j][0])
        )
      })
    )
  })
  return systems
}
