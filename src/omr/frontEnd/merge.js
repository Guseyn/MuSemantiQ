'use strict'

/**
 * Boxes of one family with IoU ≥ MERGE_IOU → one symbol.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import CLASSES from '#msq/omr/vocabulary/constants/classes.js'
import CLS_ID from '#msq/omr/vocabulary/constants/clsId.js'
import family from '#msq/omr/vocabulary/family.js'
import iou from '#msq/omr/frontEnd/iou.js'
import MERGE_IOU from '#msq/omr/frontEnd/constants/mergeIou.js'
import Sym from '#msq/omr/frontEnd/Sym.js'

export default function merge (dets, offset = 0) {
  const order = [ ...dets.keys() ].sort(
    (a, b) => dets[b].conf - dets[a].conf || a - b
  )
  const groups = []
  const heads = []
  for (const k of order) {
    const d = dets[k]
    if (!(d.cls in CLS_ID)) {
      continue
    }
    const fam = family(d.cls)
    const box = d.xyxy.map(Number)
    const g = heads.findIndex(
      ([ gf, gb ]) => gf === fam && iou(gb, box) >= MERGE_IOU
    )
    if (g >= 0) {
      groups[g].push(k)
    } else {
      groups.push([ k ])
      heads.push([ fam, box ])
    }
  }
  return groups.map((g, i) => {
    const head = dets[g[0]]
    const mass = new Map()
    let miss = 1
    for (const k of g) {
      const c = Number(dets[k].conf)
      const id = CLS_ID[dets[k].cls]
      mass.set(id, (mass.get(id) ?? 0) + c)
      miss *= 1 - Math.min(c, 0.999)
    }
    let tot = 0
    for (const m of mass.values()) {
      tot += m
    }
    const post = new Map([ ...mass ].map(([ c, m ]) => [ c, m / tot ]))
    let best = -1
    for (const [ c, p ] of post) {
      if (best < 0 || p > post.get(best)) {
        best = c
      }
    }
    return new Sym({
      i,
      cls: CLASSES[best],
      post,
      p: 1 - miss,
      n: g.length,
      box: head.xyxy.map(Number),
      attrs: { ...(head.attrs ?? {}) },
      attrP: { ...(head.attr_p ?? {}) },
      attrDist: { ...(head.attr_dist ?? {}) },
      det: g[0] + offset,
    })
  })
}
