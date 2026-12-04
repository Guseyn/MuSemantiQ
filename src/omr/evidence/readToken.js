'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's read.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import argmaxOf from '#msq/omr/evidence/argmaxOf.js'
import decodeHead from '#msq/omr/evidence/decodeHead.js'
import family from '#msq/omr/vocabulary/family.js'
import PRIOR_HEADS from '#msq/omr/evidence/constants/priorHeads.js'
import roundTo from '#msq/omr/common/roundTo.js'
import row from '#msq/omr/evidence/row.js'
import sigmoid from '#msq/omr/evidence/sigmoid.js'
import softmax from '#msq/omr/evidence/softmax.js'

export default function readToken (out, j, symCls, meta) {
  const fams = new Set([
    family(symCls),
    family(decodeHead('cls', row(out, 'cls', j))),
  ])
  const r = {}
  r.real = {
    det: roundTo(sigmoid(out.pri_real.data[j]), 4),
    p: roundTo(sigmoid(out.real.data[j]), 4),
    ev: roundTo(out.ev_real.data[j], 3),
  }
  const heads = [ 'cls' ]
  if (fams.has('note') || fams.has('rest')) {
    heads.push('dots', 'pos', 'voice', 'tup')
  }
  if (fams.has('note')) {
    heads.push('alter', 'grace')
  }
  if (fams.has('measure')) {
    heads.push('key', 'time', 'clef')
  }
  for (const k of heads) {
    const z = row(out, k, j)
    const p = softmax(z)
    const rec = { v: decodeHead(k, z), p: roundTo(Math.max(...p), 4) }
    if (PRIOR_HEADS.has(k)) {
      const zp = row(out, `pri_${k}`, j)
      const ev = row(out, `ev_${k}`, j)
      if (zp.some((v) => v !== 0)) {
        rec.det = decodeHead(k, zp)
        rec.ev = roundTo(ev[argmaxOf(z)] - ev[argmaxOf(zp)], 3)
      }
    }
    r[k] = rec
  }
  if (fams.has('measure')) {
    r.time_p = softmax(row(out, 'time', j)).map((v) => roundTo(v, 5))
  }
  if (fams.has('note')) {
    r.chord = roundTo(sigmoid(out.chord.data[j]), 4)
    r.tie = roundTo(sigmoid(out.tie.data[j]), 4)
  }
  if ((fams.has('note') || fams.has('rest')) && meta.evidence.onsetTrained) {
    const zb = row(out, 'onset_beat', j)
    const zf = row(out, 'onset_frac', j)
    const pb = softmax(zb)
    const pf = softmax(zf)
    r.onset = roundTo(argmaxOf(zb) + argmaxOf(zf) / zf.length, 4)
    r.onset_p = roundTo(Math.max(...pb) * Math.max(...pf), 4)
    r.onset_beat_p = pb.map((v) => roundTo(v, 5))
    r.onset_frac_p = pf.map((v) => roundTo(v, 5))
    r.tup_p = softmax(row(out, 'tup', j)).map((v) => roundTo(v, 5))
  }
  return r
}
