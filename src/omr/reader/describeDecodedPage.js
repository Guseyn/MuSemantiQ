'use strict'

/**
 * A decoded page as plain JSON: what `createReading` takes. It is the shape of
 * the upstream dumps in test/omr-tests/upstream/*.tap.json, and the same code
 * as tools/omr/dump-musicocr-tap.mjs, which made them, so a page read here and
 * a page read by MusicOCR can be compared byte for byte.
 *
 *   - `rd`: what `readRevised` gives (the layout and the evidence model's
 *     reading of every symbol);
 *   - `tree`: what `decodePageTree` gives;
 *   - `source`: what to say about the picture (`image`, `width`, `height`,
 *     `imgsz`, `detector`, `fingeringFilter`).
 *
 * Fractions are written 'n/d', a voice's `Map` becomes an array of
 * `{ voice, events }`, every event gets an `id` (in the order they are met),
 * spans name events by that id, and each event read from the page carries the
 * evidence model's confidence for it. The onset distributions are left out.
 */

const fraction = (value) => value && typeof value === 'object' && 'n' in value && 'd' in value
  ? `${value.n}/${value.d}`
  : value

const head = (reading) => reading === undefined
  ? undefined
  : { v: reading.v, p: reading.p, ...(reading.det !== undefined ? { det: reading.det, ev: reading.ev } : {}) }

export default function describeDecodedPage (rd, { built, drawn, plans, groups, barEnds }, source) {
  const layout = rd.layout
  const ids = new Map()
  const idOf = (event) => {
    if (!ids.has(event)) {
      ids.set(event, ids.size)
    }
    return ids.get(event)
  }
  const confidence = (symbol) => {
    const reading = rd.tok.get(symbol)
    if (!reading) {
      return null
    }
    const result = { real: reading.real.p }
    for (const key of [ 'cls', 'pos', 'dots', 'voice', 'alter', 'grace', 'tup' ]) {
      if (reading[key]) {
        result[key] = head(reading[key])
      }
    }
    if (reading.chord !== undefined) {
      result.chord = reading.chord
    }
    if (reading.tie !== undefined) {
      result.tie = reading.tie
    }
    if (reading.onset !== undefined) {
      result.onset = reading.onset
      result.onsetP = reading.onset_p
    }
    return result
  }
  const event = (e) => ({
    id: idOf(e),
    kind: e.kind,
    x: e.x,
    typ: e.typ,
    dots: e.dots,
    voice: e.voice,
    chord: e.chord,
    grace: e.grace,
    tup: e.tup,
    step: e.step,
    octave: e.octave,
    alter: e.alter,
    tie: e.tie,
    tieStop: e.tieStop,
    unpitched: e.unpitched,
    marks: e.marks,
    dur: fraction(e.dur),
    si: e.si,
    tupletMark: e.tupletMark,
    accidental: e.accidental,
    stem: e.stem,
    beams: e.beams,
    slurs: e.slurs,
    arpeggiate: e.arpeggiate,
    pre: e.pre,
    post: e.post,
    copied: e.copied,
    onset: fraction(e.onset),
    confidence: e.si >= 0 ? confidence(e.si) : null
  })
  return {
    source,
    parts: plans.map((plan) => ({ staves: plan.staves })),
    groups: groups.map(([ first, last, symbol ]) => ({ first, last, symbol })),
    systems: layout.systems.map((system) => ({ staves: system.staves })),
    staves: layout.staves.map((stave) => ({ system: stave.system, sp: stave.sp, mid: stave.mid })),
    measureLengths: barEnds.map(fraction),
    measures: built.map((measures) => measures.map((measure) => ({
      staves: measure.staves.map((stave) => stave === null
        ? null
        : {
            staff: stave.staff,
            system: layout.staves[stave.staff].system,
            bar: stave.bar,
            state: stave.state,
            marks: stave.marks,
            dirs: stave.dirs,
            voices: [ ...stave.voices.entries() ].map(([ voice, events ]) => ({ voice, events: events.map(event) }))
          })
    }))),
    spans: drawn.map((span) => ({ kind: span.kind, from: idOf(span.from), to: idOf(span.to), curve: span.curve ?? null }))
  }
}
