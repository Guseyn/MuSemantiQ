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
 *   5. layouts: `layouts/expected/<page>.json` is what MusicOCR's own detector
 *      and front end found on the pages in `pages/`
 *      (`tools/omr/dump-musicocr-layout.mjs`, described by
 *      `describePageLayout`). The port has to find the same, byte for byte:
 *        - front end: from the detections in that file and the page, `build`
 *          has to make the same layout. It needs no models.
 *        - detector: from the page, `detectPage` and `dropFingerings` have to
 *          give the same detections. It needs the models and the runtime, which
 *          `npm run omr:fetch-models` downloads; without them it is skipped
 *          with a notice, so a fresh clone passes.
 *   6. decoder: from the same detections and the evidence model's reading of
 *      every symbol, recorded upstream (`upstream/<page>.tokens.json`), the
 *      port of the decoder (`decodePageTree`, `describeDecodedPage`) has to
 *      give `upstream/<page>.tap.json`, byte for byte. It needs no models.
 *   7. image: each of those pages read from start to end by
 *      `readPageFromImage`. The decoded page has to equal
 *      `upstream/<page>.tap.json` (MusicOCR's, on the same runtime), byte for
 *      byte, and the MSQ made from its reading `msq/expected/<page>.msq`, with
 *      the page sizes measured on the picture (`calculatePageStyles`) apart,
 *      in `msq/expected/<page>.styles.json`. Needs the models too.
 *   8. files: two of the pages through `translateFilesToMsqPageFiles`, as
 *      `msq omr` runs it: the page files are named in order and equal the
 *      expected MSQ, and the all-pages file parses back into the same pages,
 *      without errors. Needs the models.
 *   9. words: the printed words read on those pages with tesseract, and where
 *      they went, equal `texts/expected/<page>.json`. Needs the models and
 *      tesseract.
 *  10. metronome: `benchmark/generated-text/omr-metronome-marks.png`, read
 *      from start to end, has the tempo marks printed on it, in their
 *      measures: a tempo word, the note (quarter, dotted quarter, half,
 *      eighth, whole, sixteenth) and the number. Needs the models and
 *      tesseract.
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
import os from 'os'
import assert from 'assert'

import { generateIntermediateStructuresForSinglePage } from '#msq/language/api.js'
import serialize from '#msq/language/serializer/serialize.js'
import createReading from '#msq/omr/reading/createReading.js'
import calculatePageStyles from '#msq/omr/pageSchema/calculatePageStyles.js'
import translateReadingToMsq from '#msq/omr/translateReadingToMsq.js'
import OMR_MODEL_SOURCES from '#msq/omr/omrModelSources.js'
import decodeImageToGrayscale from '#msq/omr/input/decodeImageToGrayscale.js'
import build from '#msq/omr/frontEnd/build.js'
import detectPage from '#msq/omr/detector/detectPage.js'
import dropFingerings from '#msq/omr/detector/dropFingerings.js'
import readPageFromImage from '#msq/omr/readPageFromImage.js'
import translateImageToMsq from '#msq/omr/translateImageToMsq.js'
import decodePageTree from '#msq/omr/reader/decodePageTree.js'
import describeDecodedPage from '#msq/omr/reader/describeDecodedPage.js'
import translateFilesToMsqPageFiles from '#msq/omr/node/translateFilesToMsqPageFiles.js'
import { generateIntermediateStructuresForMultiplePages } from '#msq/language/api.js'
import PAGE_DELIMITER from '#msq/language/pageDelimiter.js'
import UNIT_CASES from '../test/omr-tests/unit-cases.js'
import PURE_JS_CASES from '../test/omr-tests/purejsCases.js'
import TEXT_CASES from '../test/omr-tests/textCases.js'
import describePageLayout from '../test/omr-tests/describePageLayout.js'
import compareJsonNumbersLoosely from '../test/omr-tests/compareJsonNumbersLoosely.js'

const ROOT = 'test/omr-tests'
const MODEL_DIR = 'src/omr/model'
const MANIFEST = `${MODEL_DIR}/onnx/manifest.json`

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

for (const [ name, run ] of [ ...UNIT_CASES, ...PURE_JS_CASES, ...TEXT_CASES ].filter(([ name ]) => matches(name))) {
  await check(name, 'unit', run)
}

/*
  The parts of a page's description a check compares, as text, and why they
  differ when they do: runtime noise (numbers a little off) or the port.
*/
function assertSameDescription (produced, expected, what) {
  const text = JSON.stringify(produced)
  const expectedText = JSON.stringify(expected)
  if (text !== expectedText) {
    const { differences, nearNumbers } = compareJsonNumbersLoosely(produced, expected)
    assert.fail(`${what} differs from the expected one: ${nearNumbers} numbers slightly, ` +
      (differences.length > 0 ? `and first at ${differences[0].where}` : 'and nothing else'))
  }
}

const modelsAreThere = existsSync(MANIFEST) &&
  existsSync(`${MODEL_DIR}/${OMR_MODEL_SOURCES.runtime.folder}/${OMR_MODEL_SOURCES.runtime.files[0].name}`)
const pages = await namesIn(`${ROOT}/pages`, '.png')
const openedModels = modelsAreThere && (pages.length > 0 || matches('omr-metronome-marks'))
  ? await (await import('#msq/omr/node/openOmrModelsFromDisk.js')).default({ modelDir: MODEL_DIR })
  : null
const tesseractIsThere = existsSync(`${MODEL_DIR}/${OMR_MODEL_SOURCES.tesseract.folder}/${OMR_MODEL_SOURCES.tesseract.files[0].name}`)
const textReader = openedModels && tesseractIsThere
  ? await (await import('#msq/omr/node/openTextReaderFromDisk.js')).default({ modelDir: MODEL_DIR })
  : null
await fs.mkdir(`${ROOT}/layouts/actual`, { recursive: true })
await fs.mkdir(`${ROOT}/texts/actual`, { recursive: true })
for (const name of pages) {
  const image = await decodeImageToGrayscale(new Uint8Array(await fs.readFile(`${ROOT}/pages/${name}.png`)))
  const expected = JSON.parse(await fs.readFile(`${ROOT}/layouts/expected/${name}.json`, 'utf-8'))
  const { detections, imgsz, ink, linksModel } = expected
  await check(name, 'front end', async () => {
    const layout = build(structuredClone(detections), image.width, image.height, { gray: image, linksModel })
    const produced = describePageLayout({ detections, imgsz, ink, linksModel, layout })
    await fs.writeFile(`${ROOT}/layouts/actual/${name}.json`, `${JSON.stringify(produced)}\n`)
    assertSameDescription(produced.layout, expected.layout, 'the layout')
  })
  await check(name, 'decoder', async () => {
    const { revised, tokens } = JSON.parse(await fs.readFile(`${ROOT}/upstream/${name}.tokens.json`, 'utf-8'))
    const expectedTap = await fs.readFile(`${ROOT}/upstream/${name}.tap.json`, 'utf-8')
    const rd = {
      layout: build(structuredClone(detections), image.width, image.height, { gray: image, cuts: revised, linksModel }),
      tok: new Map(tokens),
      ...(revised ? { revised } : {})
    }
    const decoded = describeDecodedPage(rd, decodePageTree(rd), JSON.parse(expectedTap).source)
    if (JSON.stringify(decoded) !== expectedTap) {
      assertSameDescription(decoded, JSON.parse(expectedTap), 'the decoded page')
    }
  })
  if (openedModels) {
    await check(name, 'detector', async () => {
      const { models, meta } = openedModels
      const detected = await detectPage(image.data, image.width, image.height, models, meta)
      const produced = { imgsz: detected.imgsz, ink: detected.ink, detections: dropFingerings(detected.dets), linksModel: meta.links }
      assertSameDescription(produced, { imgsz, ink, detections, linksModel }, 'what the detector found')
    })
    await check(name, 'image to msq', async () => {
      const { models, meta } = openedModels
      const { decoded, reading } = await readPageFromImage(image, { models, meta, source: { image: `${name}.png` }, asUpstream: true })
      const expectedTap = await fs.readFile(`${ROOT}/upstream/${name}.tap.json`, 'utf-8')
      if (JSON.stringify(decoded) !== expectedTap) {
        assertSameDescription(decoded, JSON.parse(expectedTap), 'the decoded page')
      }
      // the music as the decoded page gives it, and the sizes of the page, which only the picture has, apart
      const { msqText, customStyles } = translateReadingToMsq(reading, { pageStyles: false })
      const styles = `${JSON.stringify(calculatePageStyles(reading), null, 2)}\n`
      await fs.writeFile(`${ROOT}/msq/actual/${name}.styles.json`, styles)
      assert.strictEqual(msqText, await fs.readFile(`${ROOT}/msq/expected/${name}.msq`, 'utf-8'), 'the MSQ differs from msq/expected')
      // without the sizes, only the page's colour: white, as paper is
      assert.deepStrictEqual(customStyles, { backgroundColor: 'white' })
      assert.strictEqual(styles, await fs.readFile(`${ROOT}/msq/expected/${name}.styles.json`, 'utf-8'), 'the page styles differ from msq/expected')
    })
  }
  if (textReader) {
    await check(name, 'words', async () => {
      const { models, meta } = openedModels
      const { reading } = await readPageFromImage(image, { models, meta, textReader })
      // confidences to two places: what the words are, and where, is what is checked
      const produced = JSON.stringify(reading.texts, (key, value) => key === 'confidence' ? Math.round(value * 100) / 100 : value, 2) + '\n'
      await fs.writeFile(`${ROOT}/texts/actual/${name}.json`, produced)
      assert.strictEqual(produced, await fs.readFile(`${ROOT}/texts/expected/${name}.json`, 'utf-8'), 'the words read differ from texts/expected')
    })
  }
}
if (openedModels && matches('files')) {
  await check('pages-to-files', 'files', async () => {
    const outputDir = await fs.mkdtemp(path.join(os.tmpdir(), 'msq-omr-'))
    try {
      const names = [ 'Rondo-MuzioClementi-0', 'Rondo-MuzioClementi-2' ]
      const { pageFiles, allPagesPath } = await translateFilesToMsqPageFiles({
        inputPaths: names.map((name) => `${ROOT}/pages/${name}.png`),
        outputDir,
        baseName: 'rondo',
        options: { omrModels: openedModels, writeAllPages: true, writeDiagnostics: true, pageStyles: false, asUpstream: true }
      })
      assert.deepStrictEqual(
        pageFiles.map(({ msqPath, diagnosticsPath }) => [ path.basename(msqPath), path.basename(diagnosticsPath) ]),
        [ [ 'rondo-page-01.msq', 'rondo-page-01.omr.json' ], [ 'rondo-page-02.msq', 'rondo-page-02.omr.json' ] ]
      )
      for (const [ index, name ] of names.entries()) {
        assert.strictEqual(await fs.readFile(pageFiles[index].msqPath, 'utf-8'), await fs.readFile(`${ROOT}/msq/expected/${name}.msq`, 'utf-8'))
      }
      const pagesText = (await fs.readFile(allPagesPath, 'utf-8')).split(PAGE_DELIMITER)
      assert.strictEqual(pagesText.length, 2)
      const parsed = generateIntermediateStructuresForMultiplePages({ multiplePagesText: pagesText })
      assert.deepStrictEqual(parsed.errorsForEachPage, [ [], [] ])
      assert.strictEqual(parsed.commentsForEachPage[1][0].startLineNumber, 2, 'the comment of page 2 starts after the empty line')
    } finally {
      await fs.rm(outputDir, { recursive: true, force: true })
    }
  })
}
if (textReader && matches('omr-metronome-marks')) {
  await check('omr-metronome-marks', 'metronome', async () => {
    const page = `${ROOT}/benchmark/generated-text/omr-metronome-marks`
    const tempos = (msqText) => generateIntermediateStructuresForSinglePage({ pageText: msqText }).pageSchema.measuresParams
      .map((measure, index) => measure.tempoMark ? [ index, measure.tempoMark.textValueParts.join('') ] : null).filter(Boolean)
    const image = await decodeImageToGrayscale(new Uint8Array(await fs.readFile(`${page}.png`)))
    const { msqText } = await translateImageToMsq(image, { omrModels: { ...openedModels, textReader } })
    assert.deepStrictEqual(tempos(msqText), tempos(await fs.readFile(`${page}.msq`, 'utf-8')))
  })
}
if (modelsAreThere && !tesseractIsThere) {
  process.stdout.write(yellow(`Word tests skipped: no tesseract in ${MODEL_DIR}; run npm run omr:fetch-models\n`))
}
textReader?.close()
if (!modelsAreThere) {
  process.stdout.write(yellow(`Detector tests skipped: no models or runtime in ${MODEL_DIR}; run npm run omr:fetch-models\n`))
}

console.timeEnd('Total time spent for omr tests')
process.stdout.write(`${green(`${passed.length} passed`)}, ${failed.length > 0 ? red(`${failed.length} failed`) : '0 failed'}\n`)
if (failed.length > 0) {
  failed.forEach((name) => process.stdout.write(`  ${red(name)}\n`))
  process.exit(1)
}
