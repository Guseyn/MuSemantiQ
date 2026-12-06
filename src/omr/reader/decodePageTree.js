'use strict'

/**
 * The page decoded, up to where MusicOCR would start writing MusicXML: the
 * point MuSemantiQ's reading is taken at (src/omr/reading/readingShape.md).
 *
 * `rd` is what `readRevised` gives: the layout, and the evidence model's
 * readings of every symbol. From it, this decides the parts, the measures of
 * each, and in every measure the state (clef, key, time), the marks and
 * directions, and the events of each voice, with their pitch, duration and
 * spans. Returns `{ built, drawn, plans, groups, barEnds }`:
 *
 *   - `built`: for each part, its measures, each `{ staves }`, a stave being
 *     null (not on this system) or `{ staff, bar, state, marks, dirs, voices }`;
 *   - `drawn`: the ties and slurs, `{ ref, kind, from, to, curve }`, from event
 *     to event;
 *   - `plans`: the parts, each with its staves;
 *   - `groups`: braces and brackets, `[ firstPart, lastPart, symbol ]`;
 *   - `barEnds`: each measure's length, a `Fraction`, or null.
 *
 * `describeDecodedPage` turns it into plain JSON for `createReading`.
 *
 * Adapted by hand from writeTree in MusicOCR's write.js, part of its port of
 * copisteria (Apache-2.0); see src/omr/NOTICE. writeTree goes on to write
 * MusicXML; this stops where MuSemantiQ's tap was
 * (tools/omr/musicocr-tap.patch) and returns what was decided. Also left out:
 * the score's MusicXML header (title, encoding, part list), the `title`
 * option, and `usedIds`, which only names the notes written after the tap.
 * Everything kept is unchanged.
 */

import DYN from '#msq/omr/reader/constants/dyn.js'
import NO_USER_SPANS from '#msq/omr/reader/constants/noUserSpans.js'
import alignSystems from '#msq/omr/reader/alignSystems.js'
import attach from '#msq/omr/reader/attach.js'
import barState from '#msq/omr/reader/barState.js'
import chop from '#msq/omr/reader/chop.js'
import cmpTuple from '#msq/omr/common/cmpTuple.js'
import columnLengths from '#msq/omr/reader/columnLengths.js'
import drawnTies from '#msq/omr/reader/drawnTies.js'
import event from '#msq/omr/reader/event.js'
import events from '#msq/omr/reader/events.js'
import eventsBySymbol from '#msq/omr/reader/eventsBySymbol.js'
import pageMeter from '#msq/omr/reader/pageMeter.js'
import partGroups from '#msq/omr/reader/partGroups.js'
import planParts from '#msq/omr/reader/planParts.js'
import timeLen from '#msq/omr/reader/timeLen.js'
import voices from '#msq/omr/reader/voices.js'

export default function decodePageTree (
  rd,
  {
    noteIds = false,
    written = null,
    idPrefix = '',
    spans = null,
    hairpins = null,
    dynamics = null,
  } = {}
) {
  const ids = noteIds ? idPrefix : null // to name hairpins and dynamics
  // the ties and slurs written: { ref, kind, from, to (events), curve }
  const drawn = []
  const L = rd.layout
  const plans = planParts(rd)
  const place = alignSystems(rd, plans)
  const groups = partGroups(rd, plans)
  const columns = []
  L.systems.forEach((sy, si) => {
    const cols = sy.columns.filter((c) => c.length).map((c) => Math.max(...c))
    const ncol = 1 + (cols.length ? Math.max(...cols) : -1)
    for (let c = 0; c < ncol; c++) {
      columns.push([ si, c ])
    }
  })
  const build = (opening) => {
    const allDurs = new Map()
    const built = []
    const fit = []
    for (const pl of plans) {
      const state = pl.staves.map(() => ({ key: 0, time: '4/4', clef: 'G2' }))
      const first = pl.staves.map(() => true)
      const measures = []
      const prevEvents = pl.staves.map(() => null)
      for (const [ si, c ] of columns) {
        const sy = L.systems[si]
        const m = { staves: [] }
        pl.staves.forEach((pos, ki) => {
          const staff = place[si].get(pos)
          if (staff === undefined) {
            m.staves.push(null)
            return
          }
          const cols = sy.columns[sy.staves.indexOf(staff)]
          const bars = []
          cols.forEach((cc, j) => {
            if (cc === c) {
              bars.push(j)
            }
          })
          if (!bars.length) {
            m.staves.push(null)
            return
          }
          const j = bars[0]
          state[ki] = barState(rd, staff, j, state[ki])
          if (first[ki]) {
            first[ki] = false
            if (opening !== null) {
              state[ki].time = opening
            }
          }
          let [ ev, dirs, marks ] = events(
            rd,
            staff,
            j,
            state[ki].clef,
            state[ki].key
          )
          for (const j2 of bars.slice(1)) {
            const [ ev2, dirs2, marks2 ] = events(
              rd,
              staff,
              j2,
              state[ki].clef,
              state[ki].key
            )
            ev = [ ...ev, ...ev2 ]
            dirs = [ ...dirs, ...dirs2 ]
            marks.right = marks2.right || marks.right
            marks.endings.push(...marks2.endings)
            marks.endClef = marks2.endClef || marks.endClef
            if (marks2.endKey !== undefined) {
              marks.endKey = marks2.endKey
            }
            marks.repeatBar = marks.repeatBar || marks2.repeatBar
          }
          if (marks.repeatBar && !ev.length && prevEvents[ki]) {
            ev = prevEvents[ki].map((e) =>
              event({
                ...e,
                tie: false,
                tieStop: false,
                marks: [],
                beams: [],
                slurs: [],
                pre: [],
                post: [],
                copied: true,
              })
            )
          }
          const vs = voices(
            ev,
            L.staves[staff].sp,
            pl.staves.length === 1,
            timeLen(state[ki].time),
            fit
          )
          prevEvents[ki] = ev.length ? ev : prevEvents[ki]
          m.staves.push({
            staff,
            bar: j,
            voices: vs,
            dirs,
            marks,
            state: { ...state[ki] },
          })
          if (marks.endClef) {
            state[ki].clef = marks.endClef
          }
          if (marks.endKey !== undefined) {
            state[ki].key = marks.endKey
          }
          for (const evs of vs.values()) {
            for (const e of evs) {
              allDurs.set(e.dur.key(), e.dur)
            }
          }
        })
        measures.push(m)
      }
      built.push(measures)
    }
    return [ built, allDurs, fit ]
  }

  // this app: a meter set by hand from the page's start (pipeline/edit.js)
  const [ built, allDurs ] = build(rd.userMeter ?? pageMeter(rd, build))

  // ties: a tied note's partner is the next note of its voice on the same line
  const pairs = []
  for (const measures of built) {
    const nStaves = Math.max(0, ...measures.map((m) => m.staves.length))
    for (let ki = 0; ki < nStaves; ki++) {
      const streams = new Map()
      for (const m of measures) {
        const st = ki < m.staves.length ? m.staves[ki] : null
        if (st === null) {
          continue
        }
        for (const [ v, evs ] of st.voices) {
          if (!streams.has(v)) {
            streams.set(v, [])
          }
          streams.get(v).push(...evs)
        }
      }
      for (const evs of streams.values()) {
        let group = -1
        const groupsOf = evs.map((f) => {
          group += f.kind === 'note' && f.chord ? 0 : 1
          return group
        })
        evs.forEach((e, ai) => {
          if (e.kind !== 'note' || !e.tie) {
            return
          }
          let partner = null
          let fi = ai
          for (fi = ai + 1; fi < Math.min(ai + 12, evs.length); fi++) {
            const f = evs[fi]
            if (
              f.kind === 'note' &&
              f.step === e.step &&
              f.octave === e.octave
            ) {
              partner = f
              break
            }
          }
          pairs.push([
            e,
            partner,
            partner !== null && groupsOf[fi] === groupsOf[ai] + 1,
          ])
        })
      }
    }
  }
  const curveOf = new Map()
  const kept = drawnTies(rd, pairs, curveOf)
  pairs.forEach(([ e, partner ], n) => {
    if (!kept.has(n)) {
      e.tie = false
    } else {
      partner.tieStop = true
      partner.alter = e.alter
      drawn.push({
        ref: null,
        kind: 'tie',
        from: e,
        to: partner,
        curve: curveOf.get(n) ?? null,
      })
    }
  })
  const user = rd.userSpans ?? NO_USER_SPANS
  const eventOf = eventsBySymbol(built)
  for (const span of user.list) {
    const from = eventOf.get(span.from)
    const to = eventOf.get(span.to)
    if (
      span.kind === 'tie' &&
      from?.kind === 'note' &&
      to?.kind === 'note' &&
      from !== to
    ) {
      from.tie = true
      to.tieStop = true
      drawn.push({ ...span, from, to })
    }
  }

  attach(rd, built, plans, place, drawn)
  if (noteIds) {
    // this app: ids on the ties and slurs started, to find them again
    drawn.forEach((span, k) => {
      span.id = `${idPrefix}crv-${k}`
      if (span.kind === 'tie') {
        span.from.tieId = span.id
      } else {
        span.start[2] = span.id
      }
    })
  }
  // hairpins set by hand: from the start of one note to the start of another
  (rd.userHairpins?.list ?? []).forEach((h, k) => {
    const a = eventOf.get(h.from)
    const z = eventOf.get(h.to)
    if (!a || !z || a === z) {
      return
    }
    const at = (e) => [ L.staves[L.syms[e.si].staff].system, e.x ]
    const [ first, last ] = cmpTuple(at(a), at(z)) <= 0 ? [ a, z ] : [ z, a ]
    const sym = h.sym === null ? null : L.syms[h.sym]
    const below = sym ? sym.cy > L.staves[sym.staff].mid : true
    const id = `${idPrefix}hpu-${k}`
    const type = h.kind === 'cres' ? 'crescendo' : 'diminuendo'
    first.pre.push([ 'wedge', type, below, id ])
    last.pre.push([ 'wedge', 'stop', below ])
    hairpins?.push({
      ...h,
      from: first.si,
      to: last.si,
      id: ids === null ? null : id,
    })
  });
  // dynamics set by hand: before a note
  (rd.userDynamics?.list ?? []).forEach((d, k) => {
    const e = eventOf.get(d.at)
    if (!e || !DYN.has(d.value)) {
      return
    }
    const sym = d.sym === null ? null : L.syms[d.sym]
    const below = sym ? sym.cy > L.staves[sym.staff].mid : true
    const id = `${idPrefix}dyu-${k}`
    e.pre.push([ 'dyn', d.value, below, id ])
    dynamics?.push({ ...d, at: e.si, id: ids === null ? null : id })
  })
  spans?.push(
    ...drawn.map(({ ref, kind, from, to, curve, id }) => ({
      ref,
      kind,
      from: from.si,
      to: to.si,
      curve,
      id: id ?? null,
    }))
  )

  const barEnds = columnLengths(built)
  for (const measures of built) {
    measures.forEach((m, mi) => {
      for (const st of m.staves) {
        if (st !== null && barEnds[mi] !== null) {
          for (const [ v, evs ] of st.voices) {
            const chopped = chop(evs, barEnds[mi])
            st.voices.set(v, chopped)
            for (const e of chopped) {
              allDurs.set(e.dur.key(), e.dur)
            }
          }
        }
      }
    })
  }
  return { built, drawn, plans, groups, barEnds }
}
