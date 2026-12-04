/**
 * The upstream reference for the reading: MusicOCR's decoded page, dumped as
 * JSON at the point where it would become MusicXML.
 *
 * `src/omr/reading/readingShape.md` defines the reading as what MusicOCR's
 * writer has decided just before it writes MusicXML (`built` in `writeTree`).
 * This dumps exactly that, for the pages in test/omr-tests/upstream/, so that
 * `createReading` can be checked against the reader it was adapted from
 * without running it. It is run by hand, rarely: when the pinned upstream
 * commit changes.
 *
 * It runs inside a checkout of MusicOCR at the commit pinned in
 * src/omr/omrModelSources.js, with one hook added to `writeTree`
 * (tools/omr/musicocr-tap.patch: a `tap` option, called with the tree):
 *
 *   git clone https://github.com/pauldubois98/OpticalMusicRecognition musicocr
 *   cd musicocr && git checkout 75d48c9e6c3e5be8014cb8bdd991581eec5820b1
 *   git apply <MuSemantiQ>/tools/omr/musicocr-tap.patch
 *   npm install onnxruntime-node@1.31.1 pngjs@7
 *   cp <MuSemantiQ>/tools/omr/dump-musicocr-tap.mjs scripts/
 *   node scripts/dump-musicocr-tap.mjs <MuSemantiQ>/src/omr/model/onnx <MuSemantiQ>/test/omr-tests/upstream \
 *     test_images/Rondo-MuzioClementi-0.png test_images/Rondo-MuzioClementi-1.png test_images/Rondo-MuzioClementi-2.png
 *
 * The models are ours, from `npm run omr:fetch-models` (the 2m detector); they
 * are the files MusicOCR's own model script makes. For every image it writes
 * `<name>.tap.json` (the tree) and `<name>.musicxml` (what MusicOCR writes from
 * it, to compare pitches and rhythms against). Both are deterministic: two runs
 * give the same bytes.
 *
 * In the dump, fractions are written 'n/d', a voice's `Map` is an array of
 * `{ voice, events }`, every event has an `id`, spans name events by that id,
 * and each event read from the page carries the evidence model's confidence for
 * it. The onset distributions (`dist`) are left out: they are large and the
 * reading does not use them.
 */

import { mkdirSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { detectPage } from '../src/pipeline/copisteria/detect.js'
import { dropFingerings } from '../src/pipeline/copisteria/fingerings.js'
import { readRevised } from '../src/pipeline/copisteria/read.js'
import { write, writeTree } from '../src/pipeline/copisteria/write.js'
import { loadGrayPng, loadModels } from './copisteria-node.mjs'

const [ modelsDir, outDir, ...images ] = process.argv.slice(2)
mkdirSync(outDir, { recursive: true })
const { models, meta } = await loadModels('2m', modelsDir)

const fraction = (value) => value && typeof value === 'object' && 'n' in value && 'd' in value
  ? `${value.n}/${value.d}`
  : value

const head = (reading) => reading === undefined
  ? undefined
  : { v: reading.v, p: reading.p, ...(reading.det !== undefined ? { det: reading.det, ev: reading.ev } : {}) }

for (const image of images) {
  const started = Date.now()
  const page = loadGrayPng(image)
  const detected = await detectPage(page.gray, page.width, page.height, models, meta, {})
  // The app's fingering filter stays on: the reading is taken with it.
  const dets = dropFingerings(detected.dets)
  const rd = await readRevised(dets, page.width, page.height, models, meta, {
    gray: { data: page.gray, width: page.width, height: page.height }
  })
  let tapped = null
  writeTree(rd, { tap: (tree) => { tapped = tree } })
  const musicXml = write(rd, {})
  const milliseconds = Date.now() - started

  const { built, drawn, plans, groups, barEnds } = tapped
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
  const dump = {
    source: { image: basename(image), width: page.width, height: page.height, imgsz: detected.imgsz, detector: '2m', fingeringFilter: true },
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
  const name = basename(image, '.png')
  writeFileSync(join(outDir, `${name}.tap.json`), JSON.stringify(dump))
  writeFileSync(join(outDir, `${name}.musicxml`), musicXml)
  console.log(`${name}: ${milliseconds} ms, ${dump.measures.map((one) => one.length)} measures, ${dump.spans.length} spans`)
}
