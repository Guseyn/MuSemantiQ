'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 *
 * Changed for MSQ, so keep it when porting again: a head of a grace chord
 * joins the grace note nearest to it, as a head of an ordinary chord joins an
 * ordinary note, instead of being left on its own, which put it into the chord
 * of the note after it.
 */

import decodeRhythm from '#msq/omr/reader/decodeRhythm.js'
import duration from '#msq/omr/reader/duration.js'
import event from '#msq/omr/reader/event.js'
import Fraction from '#msq/omr/common/Fraction.js'
import minBy from '#msq/omr/common/minBy.js'
import ONSET_P from '#msq/omr/reader/constants/onsetP.js'
import pyRound from '#msq/omr/common/pyRound.js'
import TYPE_QUARTERS from '#msq/omr/vocabulary/constants/typeQuarters.js'
import ZERO from '#msq/omr/common/constants/zero.js'

export default function voices (evs, sp, singleStaffPart = true, barLen = null, score = null) {
  const vs = new Map()
  for (const e of [ ...evs ].sort((a, b) => a.x - b.x)) {
    if (!vs.has(e.voice)) {
      vs.set(e.voice, [])
    }
    vs.get(e.voice).push(e)
  }
  const nVoices = vs.size
  for (const [ v, list ] of vs) {
    // MSQ: a grace chord's heads are joined too, to a grace root
    const roots = list.filter(
      (e) => e.kind === 'note' && !e.chord
    )
    const members = new Map()
    const order = []
    for (const e of list) {
      if (e.kind === 'note' && e.chord) {
        const near = roots.filter((r) => (r.grace === 'none') === (e.grace === 'none') && Math.abs(r.x - e.x) <= 1.5 * sp)
        if (near.length) {
          const root = minBy(near, (r) => Math.abs(r.x - e.x))
          if (!members.has(root)) {
            members.set(root, [])
          }
          members.get(root).push(e)
          continue
        }
        e.chord = false
      }
      order.push(e)
    }
    const sc = decodeRhythm(order, singleStaffPart && nVoices === 1, barLen)
    if (score !== null && sc !== null) {
      score.push(sc)
    }
    const out = []
    let cursor = ZERO
    for (const e of order) {
      e.dur = e.grace !== 'none' ? ZERO : duration(e.typ, e.dots, e.tup)
      if (e.grace === 'none' && e.onset !== null && e.onsetP >= ONSET_P) {
        const at = new Fraction(pyRound(e.onset * 48), 48)
        if (!at.eq(cursor)) {
          out.push(
            event({
              x: e.x - 0.01,
              kind: 'gap',
              voice: e.voice,
              dur: at.sub(cursor),
            })
          )
          cursor = at
        }
      }
      out.push(e)
      cursor = cursor.add(e.dur)
      for (const m of members.get(e) ?? []) {
        m.dur = e.dur
        m.tup = e.tup
        out.push(m)
      }
    }
    vs.set(v, out)
    const close = (run) => {
      if (run.length > 1) {
        run[run.length - 1].tupletMark = 'stop'
      } else if (run.length) {
        run[0].tupletMark = ''
      }
    }
    let run = []
    let nominal = ZERO
    let target = null
    for (const e of out) {
      if (e.chord || e.grace !== 'none') {
        continue
      }
      if (e.tup === 'none' || e.tup === 'other') {
        close(run)
        run = []
        nominal = ZERO
        target = null
        continue
      }
      const a = Number(e.tup.split('/')[0])
      if (!run.length || run[0].tup !== e.tup) {
        close(run)
        run = [ e ]
        nominal = ZERO
        target = (TYPE_QUARTERS[e.typ] ?? new Fraction(1)).mul(a)
        e.tupletMark = 'start'
      } else {
        run.push(e)
      }
      nominal = nominal.add(
        (TYPE_QUARTERS[e.typ] ?? new Fraction(1)).mul(
          new Fraction(2).sub(new Fraction(1, 2 ** e.dots))
        )
      )
      if (nominal.ge(target)) {
        close(run)
        run = []
        nominal = ZERO
        target = null
      }
    }
    close(run)
  }
  return vs
}
