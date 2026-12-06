'use strict'

/**
 * Joint onset / tuplet decoding of one voice's events in a bar (Viterbi
 * over 48ths of a quarter). Returns the log-score under barLen (time short
 * of the bar's end priced as a missed event), or null.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import dur48 from '#msq/omr/reader/dur48.js'
import END_GAP_LOGP from '#msq/omr/reader/constants/endGapLogp.js'
import GAP_LOGP from '#msq/omr/reader/constants/gapLogp.js'
import OVERLAP_LOGP from '#msq/omr/reader/constants/overlapLogp.js'
import PAST_BAR_LOGP from '#msq/omr/reader/constants/pastBarLogp.js'
import SAME_ONSET_LOGP from '#msq/omr/reader/constants/sameOnsetLogp.js'
import TUP_CHOICES from '#msq/omr/reader/constants/tupChoices.js'
import TUPLETS from '#msq/omr/vocabulary/constants/tuplets.js'

export default function decodeRhythm (order, strict = false, barLen = null) {
  // this app: a tuplet set by hand off the grid (5, 7: not in 48ths) is
  // left out, and follows the event before it
  const offGrid = (e) =>
    e.tupUser && e.tup !== 'other' && dur48(e, e.tup) === null
  for (const e of order) {
    if (offGrid(e)) {
      e.onset = null
    }
  }
  const evs = order.filter(
    (e) =>
      e.grace === 'none' &&
      (e.kind === 'note' || e.kind === 'rest') &&
      e.dist !== null &&
      !offGrid(e)
  )
  if (!evs.length) {
    return null
  }
  const G = 48
  const K = 16 * G
  const NEG = -1e18
  const L48 = barLen ? Math.trunc(barLen.valueOf() * G) : K
  const emit = (e) => {
    const out = new Float64Array(K)
    const pb = e.dist.beat.map((v) => Math.log(Math.min(1, Math.max(1e-6, v))))
    const pf = e.dist.frac.map((v) => Math.log(Math.min(1, Math.max(1e-6, v))))
    for (let b = 0; b < pb.length; b++) {
      for (let f = 0; f < pf.length; f++) {
        const k = b * pf.length + f
        if (k < K) {
          out[k] = pb[b] + pf[f]
        }
      }
    }
    for (let k = L48; k < K; k++) {
      out[k] += PAST_BAR_LOGP
    }
    return out
  }
  const tupLogp = (e, t) => {
    if (!e.dist.tup) {
      return t === e.tup ? 0 : Math.log(0.05)
    }
    return Math.log(Math.max(1e-6, e.dist.tup[TUPLETS.indexOf(t)]))
  }
  const endLogp = (e, t) => {
    const d = t !== 'other' ? dur48(e, t) : null
    const over = new Float64Array(K)
    const short = new Float64Array(K)
    if (!d) {
      return [ over, short ]
    }
    for (let k = 0; k < K; k++) {
      over[k] = k + d > L48 ? PAST_BAR_LOGP : 0
      short[k] = k + d < L48 ? END_GAP_LOGP : 0
    }
    return [ over, short ]
  }
  if (evs.length === 1) {
    const [ over, short ] = endLogp(evs[0], evs[0].tup)
    const em = emit(evs[0])
    let best = Number.NEGATIVE_INFINITY
    for (let k = 0; k < K; k++) {
      best = Math.max(best, em[k] + over[k] + short[k])
    }
    return best
  }
  // (this app: a tuplet set by hand is the only choice, when it can be)
  const choices = evs.map((e) =>
    e.tupUser && e.tup !== 'other' && dur48(e, e.tup)
      ? [ e.tup ]
      : [ ...new Set([ ...TUP_CHOICES, e.tup ]) ].filter(
          (t) => t !== 'other' && dur48(e, t)
        )
  )
  let score = emit(evs[0])
  const back = []
  for (let i = 1; i < evs.length; i++) {
    const prev = evs[i - 1]
    const em = emit(evs[i])
    const best = new Float64Array(K).fill(NEG)
    const arg = new Int32Array(K * 3)
    const pref = new Float64Array(K)
    const prefArg = new Int32Array(K)
    for (let k = 0; k < K; k++) {
      pref[k] = k ? Math.max(pref[k - 1], score[k]) : score[k]
      const cand = score[k] >= pref[k] ? k : 0
      prefArg[k] = k ? Math.max(prefArg[k - 1], cand) : cand
    }
    const suf = new Float64Array(K)
    const sufArg = new Int32Array(K)
    for (let k = K - 1; k >= 0; k--) {
      suf[k] = k < K - 1 ? Math.max(suf[k + 1], score[k]) : score[k]
    }
    for (let k = K - 1; k >= 0; k--) {
      const cand = score[k] >= suf[k] ? k : K
      sufArg[k] = k < K - 1 ? Math.min(sufArg[k + 1], cand) : cand
    }
    const set = (j, v, src, c, flag) => {
      best[j] = v
      arg[j * 3] = src
      arg[j * 3 + 1] = c
      arg[j * 3 + 2] = flag
    }
    choices[i - 1].forEach((t, c) => {
      const d = dur48(prev, t)
      if (d === null || d <= 0 || d >= K) {
        return
      }
      const tl = tupLogp(prev, t)
      for (let j = d; j < K; j++) {
        const v = score[j - d] + tl
        if (v > best[j]) {
          set(j, v, j - d, c, 0)
        }
      }
      for (let j = d + 1; j < K; j++) {
        const v = pref[j - d - 1] + tl + GAP_LOGP
        if (v > best[j]) {
          set(j, v, prefArg[j - d - 1], c, 1)
        }
      }
      if (strict) {
        return
      }
      for (let j = 0; j < K; j++) {
        const lo = Math.min(K - 1, Math.max(0, j - d + 1))
        let o = suf[lo] + tl + OVERLAP_LOGP
        let src = sufArg[lo]
        const same = score[j] + tl + SAME_ONSET_LOGP
        if (same > o) {
          o = same
          src = j
        }
        if (o > best[j]) {
          set(j, o, src, c, 2)
        }
      }
    })
    const next = new Float64Array(K)
    for (let k = 0; k < K; k++) {
      next[k] = best[k] + em[k]
    }
    score = next
    back.push(arg)
  }
  const [ over, short ] = endLogp(evs[evs.length - 1], evs[evs.length - 1].tup)
  let j = 0
  for (let k = 0; k < K; k++) {
    score[k] += over[k]
    if (score[k] > score[j]) {
      j = k
    }
  }
  const total = score[j] + short[j]
  const states = [ j ]
  const picks = []
  for (let b = back.length - 1; b >= 0; b--) {
    const k = back[b][j * 3]
    picks.push(back[b][j * 3 + 1])
    states.push(k)
    j = k
  }
  states.reverse()
  picks.reverse()
  evs.forEach((e, i) => {
    e.onset = states[i] / G
    e.onsetP = 1.0
    if (i < picks.length) {
      e.tup = choices[i][picks[i]]
    }
  })
  return total
}
