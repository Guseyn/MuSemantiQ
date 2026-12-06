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
 *   npm install pngjs@7
 *   cp <MuSemantiQ>/tools/omr/dump-musicocr-tap.mjs scripts/
 *   node scripts/dump-musicocr-tap.mjs <MuSemantiQ>/src/omr/model/onnx <MuSemantiQ>/test/omr-tests/upstream \
 *     test_images/Rondo-MuzioClementi-0.png test_images/Rondo-MuzioClementi-1.png test_images/Rondo-MuzioClementi-2.png
 *
 * The models are ours, from `npm run omr:fetch-models` (the 2m detector); they
 * are the files MusicOCR's own model script makes. They run on the
 * onnxruntime-web fetched beside them (in `<modelsDir>/../onnxruntime-web`), on
 * one thread, as MuSemantiQ runs them: two runtimes agree only to about 1e-6,
 * which can swap two detections of equal rounded confidence, and with the same
 * runtime `readPageFromImage` gives these files byte for byte. For every image it writes
 * `<name>.tap.json` (the tree) and `<name>.musicxml` (what MusicOCR writes from
 * it, to compare pitches and rhythms against). Both are deterministic: two runs
 * give the same bytes.
 *
 * In the dump, fractions are written 'n/d', a voice's `Map` is an array of
 * `{ voice, events }`, every event has an `id`, spans name events by that id,
 * and each event read from the page carries the evidence model's confidence for
 * it. The onset distributions (`dist`) are left out: they are large and the
 * reading does not use them.
 *
 * It also writes `<name>.tokens.json`: the evidence model's reading of every
 * symbol (`rd.tok`, as `[ symbol, reading ]` pairs) and the bar lines the
 * revision added (`rd.revised`, or null). With the detections in
 * test/omr-tests/layouts/expected, they are all the decoder needs, so it is
 * checked without the models.
 */

import { mkdirSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { detectPage } from '../src/pipeline/copisteria/detect.js'
import { dropFingerings } from '../src/pipeline/copisteria/fingerings.js'
import { readRevised } from '../src/pipeline/copisteria/read.js'
import { write, writeTree } from '../src/pipeline/copisteria/write.js'
import { readFileSync } from 'node:fs'
import { createModels, META_FILE, modelFiles } from '../src/pipeline/copisteria/runtime.js'
import { rgbaToGray } from '../src/pipeline/copisteria/image.js'
import { PNG } from 'pngjs'

const [ modelsDir, outDir, ...images ] = process.argv.slice(2)
mkdirSync(outDir, { recursive: true })
const runtimeDir = join(modelsDir, '../onnxruntime-web/')
const ort = await import(join(runtimeDir, 'ort.wasm.min.js'))
ort.env.wasm.wasmPaths = { mjs: join(runtimeDir, 'ort-wasm-simd-threaded.js'), wasm: join(runtimeDir, 'ort-wasm-simd-threaded.wasm') }
ort.env.wasm.numThreads = 1
const metaFile = JSON.parse(readFileSync(join(modelsDir, META_FILE), 'utf8'))
const meta = { ...metaFile, detector: metaFile.detectors['2m'], size: '2m' }
const sessions = {}
for (const [ role, name ] of Object.entries(modelFiles('2m'))) {
  sessions[role] = await ort.InferenceSession.create(new Uint8Array(readFileSync(join(modelsDir, name))))
}
const models = createModels(ort, sessions, meta)
const loadGrayPng = (file) => {
  const png = PNG.sync.read(readFileSync(file))
  return { gray: rgbaToGray(png.data, png.width, png.height), width: png.width, height: png.height }
}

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
  const plainOnly = (key, value) => {
    if (ArrayBuffer.isView(value) || value instanceof Map || value instanceof Set) {
      throw new Error(`${name}: a token reading holds a ${value.constructor.name} at "${key}"; JSON would lose it`)
    }
    return value
  }
  writeFileSync(join(outDir, `${name}.tokens.json`), `${JSON.stringify({ revised: rd.revised ?? null, tokens: [ ...rd.tok ] }, plainOnly)}\n`)
  console.log(`${name}: ${milliseconds} ms, ${dump.measures.map((one) => one.length)} measures, ${dump.spans.length} spans`)
}
