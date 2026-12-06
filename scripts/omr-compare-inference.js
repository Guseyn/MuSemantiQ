/**
 * Do the two runtimes agree? Reads a page with onnxruntime (WebAssembly, one
 * thread), recording what every network is given and gives back, then gives
 * the same inputs to the pure-JS runtime (src/omr/purejs) and reports, for
 * each output of each call, the largest difference, and how long each
 * runtime took for each network.
 *
 *   node scripts/omr-compare-inference.js [picture] [--whole]
 *   npm run omr:compare-inference
 *
 * The picture is test/omr-tests/pages/Rondo-MuzioClementi-0.png unless one is
 * given. The two runtimes agree when no output differs by more than 1e-4 of
 * its largest magnitude: logits reach 25, and float32 sums taken in another
 * order differ by about 1e-5 of that, which is all this is.
 *
 * With --whole it also reads the page from start to end with the pure-JS
 * runtime alone, and compares the music read with the benchmark's metric
 * (test/omr-tests/benchmark/compareNotes.js): a difference of 1e-6 can already
 * swap two detections the detector is equally sure of, so the readings need
 * not be the same byte for byte, only the notes. It needs the models
 * (npm run omr:fetch-models); a page takes minutes in pure JS.
 */

import fs from 'fs/promises'
import path from 'path'

import openOmrModels from '#msq/omr/detector/openOmrModels.js'
import importOnnxRuntimeFromDisk from '#msq/omr/node/importOnnxRuntimeFromDisk.js'
import createPureJsRuntime from '#msq/omr/purejs/createPureJsRuntime.js'
import readPageFromImage from '#msq/omr/readPageFromImage.js'
import decodeImageToGrayscale from '#msq/omr/input/decodeImageToGrayscale.js'
import translateReadingToMsq from '#msq/omr/translateReadingToMsq.js'
import { generateIntermediateStructuresForSinglePage } from '#msq/language/api.js'
import notesOfPageSchema from '../test/omr-tests/benchmark/notesOfPageSchema.js'
import compareNotes from '../test/omr-tests/benchmark/compareNotes.js'

const MODEL_DIR = 'src/omr/model'
const AGREEMENT = 1e-4
const picture = process.argv.slice(2).find((arg) => !arg.startsWith('--')) || 'test/omr-tests/pages/Rondo-MuzioClementi-0.png'
const whole = process.argv.includes('--whole')

const readModelFile = async (name) => new Uint8Array(await fs.readFile(path.join(MODEL_DIR, 'onnx', name)))

// the largest difference, over the output's largest magnitude (at least 1)
function largestDifference (expected, got) {
  if (expected.dims.join() !== got.dims.join()) {
    return Infinity
  }
  let largest = 0
  let magnitude = 1
  for (let i = 0; i < expected.data.length; i++) {
    largest = Math.max(largest, Math.abs(Number(expected.data[i]) - Number(got.data[i])))
    magnitude = Math.max(magnitude, Math.abs(Number(expected.data[i])))
  }
  return largest / magnitude
}

function notesOfReading (reading) {
  const { pageSchema, midiSettings } = generateIntermediateStructuresForSinglePage({ pageText: translateReadingToMsq(reading).msqText })
  return notesOfPageSchema(pageSchema, midiSettings)
}

function recording (models, calls) {
  const recorded = {}
  for (const role of [ 'trunk', 'verifier', 'evidence' ]) {
    recorded[role] = async (input) => {
      const started = performance.now()
      const output = await models[role](input)
      calls.push({ role, input, output, milliseconds: performance.now() - started })
      return output
    }
  }
  return recorded
}

const image = await decodeImageToGrayscale(new Uint8Array(await fs.readFile(picture)))
const ort = await importOnnxRuntimeFromDisk({ modelDir: MODEL_DIR, numThreads: 1 })
const reference = await openOmrModels({ ort, readModelFile })
const pure = await openOmrModels({ ort: createPureJsRuntime(), readModelFile })

const calls = []
const expectedPage = await readPageFromImage(image, { models: recording(reference.models, calls), meta: reference.meta })
console.log(`${path.basename(picture)}: ${calls.length} network calls with onnxruntime\n`)

let worst = 0
const time = {}
for (const call of calls) {
  const started = performance.now()
  const output = await pure.models[call.role](call.input)
  const milliseconds = performance.now() - started
  time[call.role] = time[call.role] || { onnxruntime: 0, pureJs: 0 }
  time[call.role].onnxruntime += call.milliseconds
  time[call.role].pureJs += milliseconds
  const differences = Object.keys(call.output).map((name) => [ name, largestDifference(call.output[name], output[name]) ])
  const largest = Math.max(...differences.map(([ , difference ]) => difference))
  worst = Math.max(worst, largest)
  const shown = differences.filter(([ , difference ]) => difference > AGREEMENT / 10).map(([ name, difference ]) => `${name} ${difference.toExponential(1)}`)
  console.log(`  ${call.role.padEnd(9)} largest relative difference ${largest.toExponential(2)}${shown.length > 0 ? `  (${shown.join(', ')})` : ''}  ${(milliseconds / 1000).toFixed(1)} s`)
}

console.log('\n  network    onnxruntime    pure JS    ratio')
for (const [ role, { onnxruntime, pureJs } ] of Object.entries(time)) {
  console.log(`  ${role.padEnd(9)} ${(onnxruntime / 1000).toFixed(1).padStart(9)} s ${(pureJs / 1000).toFixed(1).padStart(8)} s ${(pureJs / onnxruntime).toFixed(1).padStart(7)}×`)
}
console.log(`\nlargest relative difference ${worst.toExponential(2)}: ${worst <= AGREEMENT ? 'they agree' : `ABOVE ${AGREEMENT}`}`)

if (whole) {
  const started = performance.now()
  const pureJsPage = await readPageFromImage(image, { models: pure.models, meta: pure.meta })
  const seconds = ((performance.now() - started) / 1000).toFixed(1)
  if (JSON.stringify(pureJsPage.reading) === JSON.stringify(expectedPage.reading)) {
    console.log(`whole page in pure JS: ${seconds} s; the reading is the same, byte for byte`)
  } else {
    const { noteErrors, printedTokens, pitchErrors } = compareNotes(notesOfReading(expectedPage.reading), notesOfReading(pureJsPage.reading))
    console.log(`whole page in pure JS: ${seconds} s; the reading differs: ${noteErrors} of ${printedTokens} notes and bar lines (${pitchErrors} pitches) from onnxruntime's`)
  }
}
process.exit(worst <= AGREEMENT ? 0 : 1)
