'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 *
 * Changed for MSQ, so keep it when porting again: a note whose stem reaches a
 * beam over the other stave (`rd.notesUnderFarBeams`, from
 * `findNotesUnderFarBeams`) is under that beam, however far from it; and
 * a group with such a note, on two staves, is recorded, in
 * `rd.crossStaffBeamGroups` (their symbols, left to right), for the mapper to
 * put them one after the other in time. Neither changes what is decoded.
 */

import BEAM_LEVEL from '#msq/omr/reader/constants/beamLevel.js'
import BEAM_REACH from '#msq/omr/reader/constants/beamReach.js'
import clsOf from '#msq/omr/reader/clsOf.js'
import cmpTuple from '#msq/omr/common/cmpTuple.js'
import maxBy from '#msq/omr/common/maxBy.js'
import minBy from '#msq/omr/common/minBy.js'
import nextSystemFirst from '#msq/omr/reader/nextSystemFirst.js'
import NO_USER_SPANS from '#msq/omr/reader/constants/noUserSpans.js'
import OCTAVE from '#msq/omr/reader/constants/octave.js'
import real from '#msq/omr/reader/real.js'

export default function attach (rd, built, plans, place, drawn = []) {
  const L = rd.layout
  const slot = new Map()
  for (const at of place) {
    for (const [ p, k ] of at) {
      slot.set(k, p)
    }
  }
  const notesOn = new Map()
  for (const measures of built) {
    for (const m of measures) {
      for (const st of m.staves) {
        if (st === null) {
          continue
        }
        for (const evs of st.voices.values()) {
          for (const e of evs) {
            if (e.kind === 'note' && !e.copied && e.si >= 0) {
              const k = L.syms[e.si].staff
              if (!notesOn.has(k)) {
                notesOn.set(k, [])
              }
              notesOn.get(k).push(e)
            }
          }
        }
      }
    }
  }
  for (const evs of notesOn.values()) {
    evs.sort((a, b) => a.x - b.x)
  }
  const sym = L.syms
  const spanners = sym.filter((s) => s.staff >= 0 && real(rd, s.i))
  const claimed = new Set()
  const partOf = new Map()
  plans.forEach((pl, pi) => {
    for (const pos of pl.staves) {
      partOf.set(pos, pi)
    }
  })
  const underBeam = (b) => {
    const sp = L.staves[b.staff].sp
    const stB = L.staves[b.staff]
    const nearStaves = [ b.staff ]
    for (const k of [ b.staff - 1, b.staff + 1 ]) {
      if (
        k >= 0 &&
        k < L.staves.length &&
        L.staves[k].system === stB.system &&
        (partOf.get(slot.get(k)) ?? -1) ===
          (partOf.get(slot.get(b.staff)) ?? -2)
      ) {
        nearStaves.push(k)
      }
    }
    const reach = (e) => {
      const h = sym[e.si].box
      const x = b.cy < sym[e.si].cy ? h[2] : h[0]
      return b.box[0] - BEAM_REACH * sp <= x && x <= b.box[2] + BEAM_REACH * sp
    }
    const out = []
    for (const k of nearStaves) {
      for (const e of notesOn.get(k) ?? []) {
        if (
          !e.chord &&
          e.grace === 'none' &&
          !claimed.has(e) &&
          reach(e) &&
          (Math.abs(sym[e.si].cy - b.cy) <= (k === b.staff ? 8 : 4.5) * sp ||
            rd.notesUnderFarBeams?.get(e.si) === b.i) &&
          e.typ in BEAM_LEVEL
        ) {
          out.push(e)
        }
      }
    }
    return out
  }
  const beams = spanners
    .filter((s) => clsOf(rd, s.i) === 'beam')
    .sort((a, b) => a.box[0] - b.box[0])
  for (const b of beams) {
    const under = underBeam(b)
    if (under.length < 2) {
      continue
    }
    // Python iterates a set of small ints in ascending order: ties go to the lowest voice
    const voicesUnder = [ ...new Set(under.map((e) => e.voice)) ].sort(
      (x, y) => x - y
    )
    const voice = maxBy(
      voicesUnder,
      (v) => under.filter((e) => e.voice === v).length
    )
    const group = under
      .filter((e) => e.voice === voice)
      .sort((x, y) => x.x - y.x)
    if (group.length < 2) {
      continue
    }
    const lv = group.map((e) => BEAM_LEVEL[e.typ])
    for (let n = 1; n <= Math.max(...lv); n++) {
      group.forEach((e, i) => {
        if (lv[i] < n) {
          return
        }
        const prev = i > 0 && lv[i - 1] >= n
        const nxt = i + 1 < group.length && lv[i + 1] >= n
        let val =
          prev && nxt
            ? 'continue'
            : nxt
              ? 'begin'
              : prev
                ? 'end'
                : i + 1 < group.length
                  ? 'forward hook'
                  : 'backward hook'
        if (n === 1 && val.endsWith('hook')) {
          val = i === 0 ? 'begin' : 'end'
        }
        e.beams.push([ n, val ])
      })
    }
    // a group across the staves the picture showed: a stem traced to the beam
    // from the other stave (the reach to a neighbouring stave alone also
    // takes in notes of the other hand)
    if (new Set(group.map((e) => sym[e.si].staff)).size > 1 && group.some((e) => rd.notesUnderFarBeams?.get(e.si) === b.i)) {
      rd.crossStaffBeamGroups = [ ...(rd.crossStaffBeamGroups ?? []), group.map((e) => e.si) ]
    }
    for (const e of group) {
      claimed.add(e)
      if (!e.stem) {
        e.stem = b.cy < sym[e.si].cy ? 'up' : 'down'
      }
    }
  }
  // slurs
  const nums = new Map()
  const order = new Map()
  const noteOf = new Map() // symbol index → its note
  for (const evs of notesOn.values()) {
    for (const e of evs) {
      order.set(e, [ L.staves[sym[e.si].staff].system, e.x ])
      noteOf.set(e.si, e)
    }
  }
  const user = rd.userSpans ?? NO_USER_SPANS
  /** A slur from `a` to `z` (on staff `staff`), numbered. */
  const slur = (a, z, staff, byPart = false) => {
    // upstream numbers a staff's slurs; one set by hand is numbered apart
    // from all its part's (MusicXML's numbers are the part's)
    const part = partOf.get(slot.get(staff))
    const staves = byPart
      ? L.staves
        .map((_, k) => k)
        .filter((k) => partOf.get(slot.get(k)) === part)
      : [ staff ]
    const busy = staves
      .flatMap((k) => nums.get(k) ?? [])
      .filter(([ end ]) => cmpTuple(end, order.get(a)) >= 0)
      .map(([ , num ]) => num)
    let num = 1
    if (byPart) {
      num =
        Array.from({ length: 16 }, (_, x) => x + 1).find(
          (x) => !busy.includes(x)
        ) ?? 1
    } else if (busy.length < 6) {
      num = [ 1, 2, 3, 4, 5, 6 ].find((x) => !busy.includes(x))
    }
    if (!nums.has(staff)) {
      nums.set(staff, [])
    }
    nums.get(staff).push([ order.get(z), num ])
    const start = [ 'start', num ]
    a.slurs.push(start)
    z.slurs.push([ 'stop', num ])
    return start
  }
  const curves = spanners
    .filter((s) => clsOf(rd, s.i) === 'curve' && !user.claimed.has(s.i))
    .sort((a, b) => cmpTuple([ a.staff, a.box[0] ], [ b.staff, b.box[0] ]))
  for (const c of curves) {
    const st = L.staves[c.staff]
    const sp = st.sp
    const cand = (notesOn.get(c.staff) ?? []).filter(
      (e) => Math.abs(sym[e.si].cy - c.cy) <= 7 * sp
    )
    if (!cand.length) {
      continue
    }
    const near = cand
      .filter(
        (e) => c.box[0] - sp <= sym[e.si].cx && sym[e.si].cx <= c.box[2] + sp
      )
      .map((e) => sym[e.si].cy)
      .sort((a, b) => a - b)
    const over = near.length > 0 && c.cy < near[near.length >> 1]
    const yend = over ? c.box[3] : c.box[1]
    const cost = (e, x) =>
      Math.abs(sym[e.si].cx - x) / sp +
      (0.5 * Math.abs(sym[e.si].cy - yend)) / sp
    const a = minBy(cand, (e) => cost(e, c.box[0]))
    let z = minBy(cand, (e) => cost(e, c.box[2]))
    if (Math.abs(sym[a.si].cx - c.box[0]) > 2.5 * sp) {
      continue
    }
    if (Math.abs(sym[z.si].cx - c.box[2]) > 2.5 * sp) {
      if (c.box[2] < st.x1 - 3 * sp) {
        continue
      }
      const nxt = nextSystemFirst(L, notesOn, c.staff, place)
      if (nxt === null) {
        continue
      }
      z = nxt
    }
    if (a === z) {
      continue
    }
    if (a.tie && a.step === z.step && a.octave === z.octave) {
      continue
    }
    const start = slur(a, z, c.staff)
    drawn.push({ ref: null, kind: 'slur', from: a, to: z, curve: c.i, start })
  }
  // by hand: between the notes given (any staff of the page)
  for (const span of user.list) {
    if (span.kind !== 'slur') {
      continue
    }
    const a = noteOf.get(span.from)
    const z = noteOf.get(span.to)
    if (a && z && a !== z) {
      const [ first, last ] =
        cmpTuple(order.get(a), order.get(z)) <= 0 ? [ a, z ] : [ z, a ]
      const start = slur(first, last, L.syms[first.si].staff, true)
      drawn.push({ ...span, from: first, to: last, start })
    }
  }
  for (const s of spanners) {
    const c = clsOf(rd, s.i)
    const sp = L.staves[s.staff].sp
    const evs = notesOn.get(s.staff) ?? []
    if (c === 'arpeg') {
      for (const e of evs) {
        const ls = sym[e.si]
        if (
          s.box[2] - 0.5 * sp <= ls.cx &&
          ls.cx <= s.box[2] + 3 * sp &&
          s.box[1] - sp <= ls.cy &&
          ls.cy <= s.box[3] + sp
        ) {
          e.arpeggiate = true
        }
      }
    } else if (c in OCTAVE || c === 'octave_8') {
      const [ shift, typ, size ] =
        OCTAVE[c] ??
        (s.cy < L.staves[s.staff].mid ? [ 1, 'down', 8 ] : [ -1, 'up', 8 ])
      const inside = evs.filter(
        (e) => s.box[0] - sp <= sym[e.si].cx && sym[e.si].cx <= s.box[2] + sp
      )
      if (inside.length) {
        for (const e of inside) {
          e.octave += shift
        }
        inside[0].pre.push([ 'octave', [ typ, size ], shift < 0 ])
        inside[inside.length - 1].post.push([
          'octave',
          [ 'stop', size ],
          shift < 0,
        ])
      }
    } else if (c === 'pedal') {
      const inside = evs.filter(
        (e) => s.box[0] - sp <= sym[e.si].cx && sym[e.si].cx <= s.box[2] + sp
      )
      if (inside.length) {
        inside[0].pre.push([ 'pedal', 'start', true ])
        inside[inside.length - 1].post.push([ 'pedal', 'stop', true ])
      }
    } else if (
      (c === 'repeatMark_segno' || c === 'repeatMark_coda') &&
      evs.length
    ) {
      const e = minBy(evs, (ev) => Math.abs(sym[ev.si].cx - s.cx))
      e.pre.push([ c.endsWith('segno') ? 'segno' : 'coda', null, false ])
    }
  }
}
