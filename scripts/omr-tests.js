#!/usr/bin/env node

/**
 * OMR tests: what can be checked without the recognition models.
 *
 *   1. readings: every page in `test/omr-tests/upstream/` (what MusicOCR decoded,
 *      dumped as `*.tap.json`) is turned into a reading by `createReading`, and
 *      the reading has to equal `readings/expected/<page>.json`.
 *   2. msq: every reading in `readings/expected/` — those, and the `hand-*` ones
 *      written for what the pages do not have — is turned into MSQ by
 *      `translateReadingToMsq`, and
 *        - its page schema has to pass `validatePageSchema`,
 *        - the text has to equal `msq/expected/<name>.msq`,
 *        - the text has to parse without errors,
 *        - the page it parses to, written and parsed again, comes back the same.
 *   3. input: every picture in `test/omr-tests/input/` (listed, with what it
 *      tests, in its `fixtures.json`) is decoded by `decodeImageToGrayscale`,
 *      written as `input/actual/<name>.pgm`, and compared with the expected
 *      image: exactly for a PNG, within an average difference for a JPEG, which
 *      is lossy. The fixtures are made by `tools/omr/make-input-fixtures.mjs`.
 *   4. units: the small cases in `test/omr-tests/unit-cases.js`.
 *
 * End-to-end tests, from an image, need the models; they come with the
 * recognizer, and are skipped with a notice when `src/omr/model/onnx/
 * manifest.json` is not there, so a fresh clone passes.
 *
 * Whatever a run produces is written to the matching `actual` folder, so a
 * failure can be diffed and, once it is the intended output, adopted by copying
 * over the expected one.
 *
 *   node scripts/omr-tests.js              run them all
 *   node scripts/omr-tests.js --only=hand  run the ones whose name matches
 */

import fs from 'fs/promises'
import { existsSync } from 'fs'
import path from 'path'
import assert from 'assert'

import { generateIntermediateStructuresForSinglePage } from '#msq/language/api.js'
import serialize from '#msq/language/serializer/serialize.js'
import createReading from '#msq/omr/reading/createReading.js'
import translateReadingToMsq from '#msq/omr/translateReadingToMsq.js'
import OMR_MODEL_SOURCES from '#msq/omr/omrModelSources.js'
import decodeImageToGrayscale from '#msq/omr/input/decodeImageToGrayscale.js'
import UNIT_CASES from '../test/omr-tests/unit-cases.js'

const ROOT = 'test/omr-tests'
const MANIFEST = 'src/omr/model/onnx/manifest.json'

const canonicalJson = (value) => JSON.stringify(value, (key, nested) =>
  nested && typeof nested === 'object' && !Array.isArray(nested)
    ? Object.fromEntries(Object.keys(nested).sort().map((name) => [ name, nested[name] ]))
    : nested
)
const green = (text) => `\x1b[32m${text}\x1b[0m`
const red = (text) => `\x1b[31m${text}\x1b[0m`
const yellow = (text) => `\x1b[33m${text}\x1b[0m`

const only = process.argv.find((argument) => argument.startsWith('--only='))
const pattern = only ? only.slice('--only='.length) : null
const matches = (name) => !pattern || name.includes(pattern)

const passed = []
const failed = []

async function check (name, testType, run) {
  try {
    await run()
    passed.push(`${name} (${testType})`)
    process.stdout.write(`"${name}" ${green('passed')} for ${testType}\n`)
  } catch (error) {
    failed.push(`${name} (${testType})`)
    process.stdout.write(`"${name}" ${red('failed')} for ${testType}: ${error.message.split('\n')[0]}\n`)
  }
}

/*
  Grayscale images as binary PGM files, which image viewers open, so an actual
  image can be looked at beside its expected one.
*/
function pgmOf ({ width, height, data }) {
  return Buffer.concat([ Buffer.from(`P5\n${width} ${height}\n255\n`, 'latin1'), Buffer.from(data) ])
}
function imageOfPgm (bytes) {
  const [ , width, height ] = bytes.subarray(0, 32).toString('latin1').match(/^P5\s+(\d+)\s+(\d+)\s+255\s/)
  return { width: Number(width), height: Number(height), data: bytes.subarray(bytes.length - width * height) }
}

const namesIn = async (folder, extension) => (await fs.readdir(folder))
  .filter((file) => file.endsWith(extension))
  .map((file) => path.basename(file, extension))
  .filter(matches)
  .sort()

console.time('Total time spent for omr tests')

for (const name of await namesIn(`${ROOT}/upstream`, '.tap.json')) {
  await check(name, 'reading', async () => {
    const tap = JSON.parse(await fs.readFile(`${ROOT}/upstream/${name}.tap.json`, 'utf-8'))
    const reading = createReading(tap, {
      source: tap.source,
      models: { repository: OMR_MODEL_SOURCES.repository, revision: OMR_MODEL_SOURCES.revision, detector: tap.source.detector }
    })
    const produced = `${JSON.stringify(reading, null, 2)}\n`
    await fs.writeFile(`${ROOT}/readings/actual/${name}.json`, produced)
    const expected = await fs.readFile(`${ROOT}/readings/expected/${name}.json`, 'utf-8')
    assert.strictEqual(produced, expected, 'the reading differs from readings/expected')
  })
}

for (const name of await namesIn(`${ROOT}/readings/expected`, '.json')) {
  const reading = JSON.parse(await fs.readFile(`${ROOT}/readings/expected/${name}.json`, 'utf-8'))
  const { msqText, diagnostics } = translateReadingToMsq(reading)
  await fs.writeFile(`${ROOT}/msq/actual/${name}.msq`, msqText)
  await check(name, 'valid page schema', () => {
    assert.ok(diagnostics.valid, `${diagnostics.errors}`)
  })
  await check(name, 'msq', async () => {
    const expected = await fs.readFile(`${ROOT}/msq/expected/${name}.msq`, 'utf-8')
    assert.strictEqual(msqText, expected, 'the text differs from msq/expected')
  })
  const parsed = generateIntermediateStructuresForSinglePage({ pageText: msqText })
  await check(name, 'errors', () => {
    assert.deepStrictEqual(parsed.errors, [])
  })
  await check(name, 'parsed back, written and parsed again', () => {
    const again = generateIntermediateStructuresForSinglePage({
      pageText: serialize(parsed.pageSchema, parsed.customStyles, parsed.midiSettings, parsed.comments)
    })
    assert.ok(canonicalJson(again.pageSchema) === canonicalJson(parsed.pageSchema), 'the page changed')
  })
}

const fixtures = JSON.parse(await fs.readFile(`${ROOT}/input/fixtures.json`, 'utf-8'))
await fs.mkdir(`${ROOT}/input/actual`, { recursive: true })
for (const fixture of fixtures.filter(({ name }) => matches(name))) {
  await check(fixture.name, 'input', async () => {
    const image = await decodeImageToGrayscale(new Uint8Array(await fs.readFile(`${ROOT}/input/${fixture.name}`)))
    await fs.writeFile(`${ROOT}/input/actual/${path.parse(fixture.name).name}.pgm`, pgmOf(image))
    const expected = imageOfPgm(await fs.readFile(`${ROOT}/input/expected/${fixture.expected}`))
    assert.strictEqual(`${image.width}×${image.height}`, `${expected.width}×${expected.height}`, 'the size differs')
    let difference = 0
    for (let index = 0; index < image.data.length; index++) {
      difference += Math.abs(image.data[index] - expected.data[index])
    }
    const mean = difference / image.data.length
    assert.ok(mean <= fixture.maxMeanDifference, `on average ${mean.toFixed(2)} from the expected image, more than ${fixture.maxMeanDifference}`)
  })
}

for (const [ name, run ] of UNIT_CASES.filter(([ name ]) => matches(name))) {
  await check(name, 'unit', run)
}

if (!existsSync(MANIFEST)) {
  process.stdout.write(yellow(`End-to-end tests skipped: no models (${MANIFEST}); run npm run omr:fetch-models\n`))
}

console.timeEnd('Total time spent for omr tests')
process.stdout.write(`${green(`${passed.length} passed`)}, ${failed.length > 0 ? red(`${failed.length} failed`) : '0 failed'}\n`)
if (failed.length > 0) {
  failed.forEach((name) => process.stdout.write(`  ${red(name)}\n`))
  process.exit(1)
}
