/**
 * How well sheet music recognition reads, measured: every page of the
 * benchmark is read from its picture to MSQ, the MSQ is parsed back, and the
 * notes it sounds are compared with the notes printed on the page.
 *
 *   node scripts/omr-benchmark.js [--set=<name>] [--only=<part of a name>] [--size=2m|28m] [--photo]
 *   npm run omr:benchmark
 *
 * --photo reads every page as the API reads a photo (straightened, and its
 * light evened out first), and writes results-photo.json instead.
 *
 * The sets, in test/omr-tests/benchmark/:
 *
 *   rondo           three phone photos of a printed page, with pencil marks on
 *                   them (Clementi, Rondo, MusicOCR's test pictures). What is
 *                   printed comes from a reference MIDI of the piece, by
 *                   measure (rondo/manifest.json).
 *   generated       pages MSQ drew itself, from visual tests, so what is
 *                   printed is their MSQ (generated/, made by
 *                   tools/omr/render-benchmark-pages.mjs).
 *   generated-scan  the same pages as a scanner might give them: turned by 1°,
 *                   a little blurred, grainy, JPEG.
 *   generated-text  pages MSQ drew with printed words, for the OCR.
 *   visual          every visual test, drawn by MSQ (visual/, which git
 *                   ignores: `npm run omr:benchmark:draw-visual` draws it).
 *                   Measured only when it has been drawn.
 *
 * For each page it reports:
 *
 *   - the note error rate and the pitch error rate (compareNotes.js): what a
 *     person has to change, one note or bar line at a time, over what is
 *     printed;
 *   - whether the page schema is valid and the MSQ parses with no errors;
 *   - the repairs the mapper made;
 *   - how long each step took.
 *
 * Each set's rates are its errors over its notes, all pages together. The
 * results, with the machine and the models they were measured with, go to
 * test/omr-tests/benchmark/results.json (results-photo.json with --photo). It needs the models
 * (npm run omr:fetch-models) and takes about 8 seconds a page.
 */

import fs from 'fs/promises'
import { existsSync } from 'fs'
import os from 'os'
import path from 'path'

import { generateIntermediateStructuresForSinglePage } from '#msq/language/api.js'
import setupOmrModels from '#msq/omr/setupOmrModels.js'
import translateImageToMsq from '#msq/omr/translateImageToMsq.js'
import notesOfPageSchema from '../test/omr-tests/benchmark/notesOfPageSchema.js'
import notesOfReferenceMidi from '../test/omr-tests/benchmark/notesOfReferenceMidi.js'
import compareNotes from '../test/omr-tests/benchmark/compareNotes.js'
import textsOfPageSchema, { normalizeWord } from '../test/omr-tests/benchmark/textsOfPageSchema.js'
import compareTexts from '../test/omr-tests/benchmark/compareTexts.js'

const ROOT = 'test/omr-tests/benchmark'
const MODEL_DIR = 'src/omr/model'

const option = (name) => process.argv.slice(2).find((arg) => arg.startsWith(`--${name}=`))?.split('=')[1]
const onlySet = option('set')
const only = option('only')
const size = option('size') || '2m'
const photo = process.argv.includes('--photo')
const preprocess = { orientation: photo, illumination: photo }

function notesOfMsq (msqText) {
  const { pageSchema, midiSettings, errors } = generateIntermediateStructuresForSinglePage({ pageText: msqText })
  return { notes: notesOfPageSchema(pageSchema, midiSettings), texts: textsOfPageSchema(pageSchema), errors }
}

async function rondoPages () {
  const reference = JSON.parse(await fs.readFile(`${ROOT}/rondo/manifest.json`, 'utf-8'))
  const midi = new Uint8Array(await fs.readFile(`${ROOT}/rondo/${reference.midi}`))
  const { pages: texts } = JSON.parse(await fs.readFile(`${ROOT}/rondo/texts.json`, 'utf-8'))
  return reference.pages.map(({ name }) => ({
    name,
    picture: `test/omr-tests/pages/${name}.png`,
    printed: () => notesOfReferenceMidi(midi, reference, name),
    printedTexts: async () => (texts[name] || []).flatMap(({ kind, text }) => text.split(/\s+/).map(normalizeWord).filter(Boolean).map((word) => ({ kind, word })))
  }))
}

async function generatedPages (suffix, folder = 'generated') {
  const { pages } = JSON.parse(await fs.readFile(`${ROOT}/${folder}/manifest.json`, 'utf-8'))
  return pages.map(({ name }) => ({
    name,
    picture: `${ROOT}/${folder}/${name}${suffix}`,
    printed: async () => notesOfMsq(await fs.readFile(`${ROOT}/${folder}/${name}.msq`, 'utf-8')).notes,
    printedTexts: async () => notesOfMsq(await fs.readFile(`${ROOT}/${folder}/${name}.msq`, 'utf-8')).texts
  }))
}

const SETS = {
  'rondo': rondoPages,
  'generated': () => generatedPages('.png'),
  'generated-scan': () => generatedPages('-scan.jpg'),
  'generated-text': () => generatedPages('.png', 'generated-text'),
  'visual': async () => existsSync(`${ROOT}/visual/manifest.json`) ? generatedPages('.png', 'visual') : []
}

function rates (pages) {
  const sum = (field) => pages.reduce((total, page) => total + page[field], 0)
  return {
    pages: pages.length,
    printedNotes: sum('printedNotes'),
    noteErrorRate: sum('noteErrors') / Math.max(1, sum('printedTokens')),
    pitchErrorRate: sum('pitchErrors') / Math.max(1, sum('printedNotes')),
    valid: pages.filter((page) => page.valid).length,
    parsedWithoutErrors: pages.filter((page) => page.parseErrors === 0).length,
    repairs: sum('repairs'),
    printedWords: sum('printedWords'),
    wordsFound: sum('foundWords') / Math.max(1, sum('printedWords')),
    wordsRight: sum('foundWords') / Math.max(1, sum('readWords')),
    secondsPerPage: sum('milliseconds') / 1000 / Math.max(1, pages.length)
  }
}

const percent = (value) => `${(value * 100).toFixed(1)}%`.padStart(7)

if (!existsSync(`${MODEL_DIR}/onnx/manifest.json`)) {
  console.error('The models are not there: run npm run omr:fetch-models first.')
  process.exit(1)
}
const omrModels = await setupOmrModels({ modelDir: MODEL_DIR, size })
let peakMemory = process.memoryUsage().rss
let modelsUsed = null
const results = {}

for (const [ setName, pagesOfSet ] of Object.entries(SETS)) {
  if (onlySet && onlySet !== setName) {
    continue
  }
  const pages = (await pagesOfSet()).filter((page) => !only || page.name.includes(only))
  if (pages.length === 0) {
    continue
  }
  console.log(`\n${setName}`)
  console.log(`  ${'page'.padEnd(34)} ${'notes'.padStart(6)} ${'note err'.padStart(8)} ${'pitch err'.padStart(9)}  valid parses repairs  seconds  words found  right`)
  const measured = []
  for (const page of pages) {
    const started = Date.now()
    const { msqText, diagnostics } = await translateImageToMsq(new Uint8Array(await fs.readFile(page.picture)), {
      omrModels,
      preprocess,
      name: path.basename(page.picture)
    })
    const milliseconds = Date.now() - started
    const read = notesOfMsq(msqText)
    const printed = await page.printed()
    const comparison = compareNotes(printed, read.notes)
    const textComparison = compareTexts(await page.printedTexts(), read.texts)
    peakMemory = Math.max(peakMemory, process.memoryUsage().rss)
    modelsUsed = modelsUsed ?? diagnostics.models
    const result = {
      name: page.name,
      ...comparison,
      ...textComparison,
      valid: diagnostics.valid,
      parseErrors: read.errors.length,
      repairs: diagnostics.repairs.length,
      milliseconds,
      timings: diagnostics.timings
    }
    measured.push(result)
    console.log(`  ${page.name.padEnd(34)} ${String(comparison.printedNotes).padStart(6)} ${percent(comparison.noteErrorRate).padStart(8)} ${percent(comparison.pitchErrorRate).padStart(9)}  ${(diagnostics.valid ? 'yes' : 'NO').padEnd(5)} ${(read.errors.length === 0 ? 'yes' : 'NO').padEnd(6)} ${String(result.repairs).padStart(7)} ${(milliseconds / 1000).toFixed(1).padStart(8)}  ${`${textComparison.foundWords}/${textComparison.printedWords}`.padStart(11)} ${`${textComparison.foundWords}/${textComparison.readWords}`.padStart(6)}`)
  }
  results[setName] = { total: rates(measured), pages: measured }
  const total = results[setName].total
  console.log(`  ${'all pages'.padEnd(34)} ${String(total.printedNotes).padStart(6)} ${percent(total.noteErrorRate).padStart(8)} ${percent(total.pitchErrorRate).padStart(9)}  ${`${total.valid}/${total.pages}`.padEnd(5)} ${`${total.parsedWithoutErrors}/${total.pages}`.padEnd(6)} ${String(total.repairs).padStart(7)} ${total.secondsPerPage.toFixed(1).padStart(8)}  ${percent(total.wordsFound).padStart(11)} ${percent(total.wordsRight).padStart(6)}`)
}

// a run of some sets or pages keeps the other sets' results, and is not merged into a set
const resultsFile = `${ROOT}/${photo ? 'results-photo' : 'results'}.json`
const earlier = existsSync(resultsFile) ? JSON.parse(await fs.readFile(resultsFile, 'utf-8')).sets : {}
if (only) {
  console.log(`\n--only: not written to ${resultsFile}`)
  process.exit(0)
}
await fs.writeFile(resultsFile, JSON.stringify({
  measuredWith: {
    detector: size,
    preprocess,
    models: modelsUsed,
    node: process.version,
    cpu: os.cpus()[0]?.model ?? null,
    threads: 1,
    peakMemoryMegabytes: Math.round(peakMemory / 1024 / 1024)
  },
  sets: { ...earlier, ...results }
}, null, 2) + '\n')
console.log(`\npeak memory ${Math.round(peakMemory / 1024 / 1024)} MB; written to ${resultsFile}`)
