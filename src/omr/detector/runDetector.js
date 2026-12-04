'use strict'

/**
 * Detections of one prepared page. `models.trunk(tensor)` →
 * { f, obj, reg }, `models.verifier({ f, reg, cy, cx })` →
 * { cls, refine, attr, r }; tensors are { data, dims }.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's detect.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import batchedNms from '#msq/omr/detector/batchedNms.js'
import CONF from '#msq/omr/detector/constants/conf.js'
import NMS_IOU from '#msq/omr/detector/constants/nmsIou.js'
import peaks from '#msq/omr/detector/peaks.js'
import roundTo from '#msq/omr/common/roundTo.js'
import softmaxSlice from '#msq/omr/detector/softmaxSlice.js'

export default async function runDetector (prepared, models, meta, conf = CONF) {
  const { stride, kInfer } = meta.detector
  const nCls = meta.classes.length
  const out = await models.trunk({ data: prepared.data, dims: prepared.dims })
  const [ , , h, w ] = out.obj.dims
  const found = peaks(out.obj.data, h, w, kInfer, conf * 0.5)
  if (found.length === 0) {
    return []
  }
  const n = found.length
  const cy = new BigInt64Array(n)
  const cx = new BigInt64Array(n)
  found.forEach((p, i) => {
    cy[i] = BigInt(Math.floor(p.idx / w))
    cx[i] = BigInt(p.idx % w)
  })
  const v = await models.verifier({
    f: out.f,
    reg: out.reg,
    cy: { data: cy, dims: [ 1, n ] },
    cx: { data: cx, dims: [ 1, n ] },
  })
  const nOut = nCls + 1
  const nAttr = v.attr.dims[2]
  const boxes = []
  const scores = []
  const classes = []
  const rows = []
  for (let i = 0; i < n; i++) {
    const p = softmaxSlice(v.cls.data, i * nOut, nOut)
    let c = 0
    for (let j = 1; j < nCls; j++) {
      if (p[j] > p[c]) {
        c = j
      }
    }
    const score = Math.fround(found[i].score * p[c])
    if (!(score > conf)) {
      continue
    }
    const r = [ 0, 1, 2, 3 ].map((k) => v.r.data[i * 4 + k])
    const ref = v.refine.data
    const r0 = Math.fround(r[0] + ref[i * 4 + 2])
    const r1 = Math.fround(r[1] + ref[i * 4 + 3])
    const r2 = Math.fround(r[2] + ref[i * 4 + 0])
    const r3 = Math.fround(r[3] + ref[i * 4 + 1])
    const bw = Math.fround(Math.exp(r0) * stride)
    const bh = Math.fround(Math.exp(r1) * stride)
    const x = Math.fround((Number(cx[i]) + r2) * stride)
    const y = Math.fround((Number(cy[i]) + r3) * stride)
    boxes.push([
      Math.fround(x - bw / 2),
      Math.fround(y - bh / 2),
      Math.fround(x + bw / 2),
      Math.fround(y + bh / 2),
    ])
    scores.push(score)
    classes.push(c)
    rows.push(i)
  }
  const keep = batchedNms(boxes, scores, classes, NMS_IOU)
  const s = prepared.scale
  const dets = []
  for (const k of keep) {
    const cls = meta.classes[classes[k]]
    const b = boxes[k].map((u) => u / s)
    const rec = {
      cls,
      conf: roundTo(scores[k], 3),
      xyxy: b.map((u) => roundTo(u, 1)),
      bbox: [ b[0], b[1], b[2] - b[0], b[3] - b[1] ],
    }
    if (meta.attrClassPrefixes.includes(cls.split('_')[0])) {
      const attrs = {}
      const attrP = {}
      const attrDist = {}
      for (const a of meta.attrs) {
        const p = softmaxSlice(v.attr.data, rows[k] * nAttr + a.offset, a.size)
        let best = 0
        for (let j = 1; j < a.size; j++) {
          if (p[j] > p[best]) {
            best = j
          }
        }
        attrs[a.name] = a.vocab[best]
        attrP[a.name] = roundTo(p[best], 4)
        if (a.vocab.length <= 12) {
          const dist = {}
          for (let j = 0; j < a.size; j++) {
            if (p[j] >= 0.005) {
              dist[a.vocab[j]] = roundTo(p[j], 4)
            }
          }
          attrDist[a.name] = dist
        }
      }
      rec.attrs = attrs
      rec.attr_p = attrP
      rec.attr_dist = attrDist
    }
    dets.push(rec)
  }
  return dets
}
