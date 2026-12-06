'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 *
 * Changed for MSQ, so keep it when porting again: a key signature inside the
 * measure, after its first note, is in force for the notes after it, as a clef
 * there is; it is a `key` direction, and `marks.endKey` when there is one, for
 * the measures after it. A measure without one is read as MusicOCR reads it.
 */

import AFTER_MARK from '#msq/omr/reader/constants/afterMark.js'
import ARTIC from '#msq/omr/reader/constants/artic.js'
import BAR_RIGHT from '#msq/omr/reader/constants/barRight.js'
import barBox from '#msq/omr/frontEnd/barBox.js'
import clefOfCls from '#msq/omr/reader/clefOfCls.js'
import clsOf from '#msq/omr/reader/clsOf.js'
import cmpTuple from '#msq/omr/common/cmpTuple.js'
import decodeAlters from '#msq/omr/reader/decodeAlters.js'
import dists from '#msq/omr/reader/dists.js'
import DYN from '#msq/omr/reader/constants/dyn.js'
import event from '#msq/omr/reader/event.js'
import fam from '#msq/omr/reader/fam.js'
import keyAlter from '#msq/omr/vocabulary/keyAlter.js'
import maxBy from '#msq/omr/common/maxBy.js'
import minBy from '#msq/omr/common/minBy.js'
import ORNAMENT from '#msq/omr/reader/constants/ornament.js'
import pitch from '#msq/omr/reader/pitch.js'
import real from '#msq/omr/reader/real.js'
import TECH from '#msq/omr/reader/constants/tech.js'
import typeOf from '#msq/omr/reader/typeOf.js'

export default function events (rd, staff, bar, clef, key) {
  const L = rd.layout
  const st = L.staves[staff]
  const sp = st.sp
  const syms = L.syms
    .filter(
      (s) =>
        s.staff === staff &&
        s.bar === bar &&
        real(rd, s.i) &&
        s.fam !== 'measure'
    )
    .sort((a, b) => a.cx - b.cx)
  const clefChanges = syms
    .filter((s) => fam(clsOf(rd, s.i)) === 'clef')
    .map((s) => [ s.cx, clefOfCls(clsOf(rd, s.i)) ])
    .sort(cmpTuple)
  const notesX = syms
    .filter((s) => [ 'note', 'rest' ].includes(fam(clsOf(rd, s.i))))
    .map((s) => s.cx)
  const firstX = notesX.length ? Math.min(...notesX) : Number.POSITIVE_INFINITY
  const midClefs = clefChanges.filter(([ x ]) => x > firstX)
  const midKeys = syms
    .filter((s) => fam(clsOf(rd, s.i)) === 'keySig' && s.cx > firstX)
    .map((s) => [ s.cx, fifthsOfKeySig(clsOf(rd, s.i)) ])
    .sort(cmpTuple)
  const evs = []
  let dirs = []
  const marks = {
    left: null,
    right: null,
    endings: [],
    multirest: null,
    repeatBar: false,
    endClef: midClefs.length ? midClefs[midClefs.length - 1][1] : null,
    meter: syms.some((s) => fam(clsOf(rd, s.i)) === 'meterSig'),
  }
  if (midKeys.length) {
    marks.endKey = midKeys[midKeys.length - 1][1]
  }
  const [ bx0, , bx1 ] = barBox(L, staff, bar)
  for (const s of syms) {
    const r = rd.tok.get(s.i)
    const c = r.cls.v
    const f = fam(c)
    if (f === 'note') {
      let cur = clef
      for (const [ x, cc ] of midClefs) {
        if (x < s.cx) {
          cur = cc
        }
      }
      const [ step, octv ] = pitch(cur, r.pos.v)
      let curKey = key
      for (const [ x, kk ] of midKeys) {
        if (x < s.cx) {
          curKey = kk
        }
      }
      const alt = r.alter.v === 'key' ? keyAlter(step, curKey) : r.alter.v
      const stemDir = s.attrs.stem_dir
      evs.push(
        event({
          x: s.cx,
          kind: 'note',
          typ: typeOf(c),
          dots: r.dots.v,
          voice: r.voice.v,
          chord: (r.chord ?? 0) > 0.5,
          grace: r.grace.v,
          tup: r.tup.v,
          tupUser: !!r.tup.user,
          step,
          octave: octv,
          alter: alt,
          tie: (r.tie ?? 0) > 0.5,
          unpitched: cur === 'perc',
          si: s.i,
          stem: stemDir === 'up' || stemDir === 'down' ? stemDir : '',
          onset: r.onset ?? null,
          onsetP: r.onset_p ?? 0,
          dist: dists(r),
        })
      )
    } else if (f === 'rest') {
      evs.push(
        event({
          x: s.cx,
          kind: 'rest',
          typ: typeOf(c),
          dots: r.dots.v,
          voice: r.voice.v,
          tup: r.tup.v,
          tupUser: !!r.tup.user,
          si: s.i,
          onset: r.onset ?? null,
          onsetP: r.onset_p ?? 0,
          dist: dists(r),
        })
      )
    } else if (f === 'mRest') {
      evs.push(event({ x: s.cx, kind: 'mrest', voice: 1, si: s.i }))
    } else if (f === 'multiRest') {
      marks.multirest = 1
      evs.push(event({ x: s.cx, kind: 'mrest', voice: 1, si: s.i }))
    } else if (f === 'mRpt' || f === 'multiRpt') {
      marks.repeatBar = true
    } else if (
      f === 'dynam' &&
      DYN.has(c.slice('dynam_'.length)) &&
      !rd.userDynamics?.claimed.has(s.i)
    ) {
      dirs.push([
        s.cx,
        'dyn',
        c.slice('dynam_'.length),
        s.cy > st.mid,
        s.i, // this app: the dynamic's symbol, to name it (see direction)
      ])
    } else if (
      f === 'hairpin' &&
      (c === 'hairpin_cres' || c === 'hairpin_dim') &&
      !rd.userHairpins?.claimed.has(s.i)
    ) {
      dirs.push([
        s.box[0],
        'wedge',
        c === 'hairpin_cres' ? 'crescendo' : 'diminuendo',
        s.cy > st.mid,
        s.i, // this app: the hairpin's symbol, to name it (see direction)
      ])
      dirs.push([ s.box[2], 'wedge', 'stop', s.cy > st.mid ])
    } else if (c in ARTIC || c in TECH || c in ORNAMENT || c === 'fermata') {
      dirs.push([ s.cx, 'mark', c, s.cy ])
    } else if (c in AFTER_MARK) {
      const left = evs.filter(
        (e) => e.kind === 'note' && e.x < s.cx && s.cx - e.x < 5 * sp
      )
      if (left.length) {
        maxBy(left, (e) => e.x).marks.push(c)
      }
    } else if (f === 'barLine') {
      if (c === 'barLine_repeat_start' && s.cx < (bx0 + bx1) / 2) {
        marks.left = 'repeat_start'
      } else if (c in BAR_RIGHT && s.cx >= (bx0 + bx1) / 2) {
        marks.right = c
      }
    } else if (f === 'ending') {
      marks.endings.push([ c.slice('ending_'.length), s.box ])
    } else if (f === 'clef' && s.cx > firstX) {
      dirs.push([ s.cx, 'clef', clefOfCls(c), null ])
    } else if (f === 'keySig' && s.cx > firstX) {
      dirs.push([ s.cx, 'key', fifthsOfKeySig(c), null ])
    }
  }
  decodeAlters(rd, syms, evs, sp)
  for (const [ x, , c ] of dirs.filter((d) => d[1] === 'mark')) {
    const cands = evs.filter(
      (e) => e.kind === 'note' && Math.abs(e.x - x) < 1.5 * sp
    )
    if (cands.length) {
      minBy(cands, (e) => Math.abs(e.x - x)).marks.push(c)
    }
  }
  dirs = dirs.filter((d) => d[1] !== 'mark')
  // this app: articulations set by hand (see pipeline/edit.js) replace those
  // read for the note
  for (const e of evs) {
    const set = e.kind === 'note' ? rd.tok.get(e.si)?.artic : null
    if (set?.user) {
      e.marks = [ ...e.marks.filter((c) => !(c in ARTIC)), ...set.v ]
    }
  }
  return [ evs, dirs, marks ]
}

// the fifths of a key signature's class: keySig_3s is 3, keySig_2f is -2
function fifthsOfKeySig (cls) {
  const name = cls.slice('keySig_'.length)
  const count = parseInt(name, 10) || 0
  return name.endsWith('f') ? -count : count
}
