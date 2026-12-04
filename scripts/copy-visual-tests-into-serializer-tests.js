#!/usr/bin/env node

/**
 * The visual tests, copied into the serializer tests.
 *
 * The visual tests are the largest body of real MSQ the project has: whole
 * scores, every command, every spelling. The serializer tests are small pages
 * built one feature at a time. Copying the first into the second means every
 * score the engine is known to draw also has to survive being written back as
 * text and parsed again — which is what anything that builds a page schema
 * without the parser (an importer, a recognizer) relies on.
 *
 *   node scripts/copy-visual-tests-into-serializer-tests.js              copy them all
 *   node scripts/copy-visual-tests-into-serializer-tests.js --only=slur  copy the ones whose name matches
 *
 * and then, as for any serializer test:
 *
 *   npm run test:serializer:all
 *
 * For every visual test this parses its MSQ once and writes the five files a
 * serializer test is made of, under the visual test's name with a `visual-`
 * prefix:
 *
 *   page-schema/expected/visual-<name>.json     what the parser made of it
 *   custom-styles/expected/visual-<name>.json
 *   midi-settings/expected/visual-<name>.json
 *   comments/expected/visual-<name>.json
 *   msq/expected/visual-<name>.txt              what the serializer writes for it now
 *
 * A visual test of several pages is copied whole, as a test of several pages:
 * each input is then an array with one entry per page.
 *
 * The expected MSQ is the serializer's output at the time of copying. It is
 * meant to be read once, and from then on it pins the wording down; the round
 * trip — parsing it back to the same four inputs — is checked on every run
 * either way. After a change to the serializer, copy the affected tests again
 * to take its new output.
 *
 * A full copy (no --only) also writes `visual-all-in-one`: every copied test,
 * page after page, as a single document of many pages. It is the one test that
 * crosses from one score into the next, so it is where state that leaks between
 * pages would show, and its run time is a baseline for long documents.
 *
 * Only one font's folder is read. Both hold the same scores; the other differs
 * only by the line that chooses its music font. Visual tests that are meant to
 * fail to parse (the ones that test error messages) are not copied: a page
 * with errors has no schema worth writing back.
 *
 * The same is done for the MSQ written for the serializer alone, kept in
 * `test/serializer-tests/sources/`: scores that go where the visual tests do
 * not, such as a long document of many lines and pages. Each becomes a test
 * under its own file name, without a prefix. A source has to parse without
 * errors; one that does not stops the copy, since it is a mistake in the source.
 */

import fs from 'fs/promises'
import path from 'path'

import {
  generateIntermediateStructuresForMultiplePages,
  serializeMultiplePages,
  serializeSinglePage,
  PAGE_DELIMITER
} from '#msq/api.js'

const VISUAL_TESTS = 'test/visual-tests/bravura/msq'
const SERIALIZER_TESTS = 'test/serializer-tests'
const SOURCES = `${SERIALIZER_TESTS}/sources`
const PREFIX = 'visual-'
const ALL_IN_ONE = `${PREFIX}all-in-one`

/*
  The parse result's field for each input folder of a serializer test.
*/
const INPUTS = [
  { folder: 'page-schema', field: 'pageSchemaForEachPage' },
  { folder: 'custom-styles', field: 'customStylesForEachPage' },
  { folder: 'midi-settings', field: 'midiSettingsForEachPage' },
  { folder: 'comments', field: 'commentsForEachPage' }
]

const only = process.argv.find((argument) => argument.startsWith('--only='))
const pattern = only ? only.slice('--only='.length) : null

const visualTestFiles = (await fs.readdir(VISUAL_TESTS))
  .filter((file) => file.endsWith('.txt'))
  .filter((file) => !pattern || file.includes(pattern))
  .sort()

const copied = []
const skipped = []

/*
  The text of every copied test, in order, for the all-in-one test.
*/
const allTestsText = []

for (const file of visualTestFiles) {
  const visualTestName = path.basename(file, '.txt')
  const text = await fs.readFile(`${VISUAL_TESTS}/${file}`, 'utf-8')
  const pagesText = text.split(PAGE_DELIMITER)

  const parsed = generateIntermediateStructuresForMultiplePages({
    multiplePagesText: pagesText
  })
  if (parsed.errorsForEachPage.flat().length > 0) {
    skipped.push(visualTestName)
    continue
  }

  await writeSerializerTest(`${PREFIX}${visualTestName}`, parsed)
  copied.push(visualTestName)
  allTestsText.push(text)
}

/*
  The tests are joined as a document of many pages is written — each one on the
  line after a delimiter — and split again, so that every page but the first
  starts the way a later page of a real document does.
*/
const allPagesText = allTestsText.join(`${PAGE_DELIMITER}\n`).split(PAGE_DELIMITER)
if (!pattern) {
  await writeSerializerTest(
    ALL_IN_ONE,
    generateIntermediateStructuresForMultiplePages({ multiplePagesText: allPagesText }),
    { forceMultiplePages: true }
  )
}

const sourceFiles = (await fs.readdir(SOURCES))
  .filter((file) => file.endsWith('.txt'))
  .filter((file) => !pattern || file.includes(pattern))
  .sort()

for (const file of sourceFiles) {
  const sourceName = path.basename(file, '.txt')
  const parsed = generateIntermediateStructuresForMultiplePages({
    multiplePagesText: (await fs.readFile(`${SOURCES}/${file}`, 'utf-8')).split(PAGE_DELIMITER)
  })
  const errors = parsed.errorsForEachPage.flat()
  if (errors.length > 0) {
    throw new Error(`${SOURCES}/${file} does not parse:\n  ${errors.join('\n  ')}`)
  }
  await writeSerializerTest(sourceName, parsed)
}

process.stdout.write(
  `Copied ${sourceFiles.length} serializer sources and ${copied.length} visual tests into ${SERIALIZER_TESTS}` +
  `${pattern ? '' : `, plus "${ALL_IN_ONE}" (${allPagesText.length} pages)`}.\n`
)
if (skipped.length > 0) {
  process.stdout.write(`Not copied, because they are meant to have errors: ${skipped.join(', ')}.\n`)
}

/**
 * Write the five files of one serializer test from a multi-page parse result.
 *
 * A parse of one page is stored as that page — the shape every other
 * serializer test has; a parse of several is stored as arrays of pages.
 */
async function writeSerializerTest (testName, parsed, { forceMultiplePages = false } = {}) {
  const isMultiplePages = forceMultiplePages || parsed.pageSchemaForEachPage.length > 1

  const msqText = isMultiplePages
    ? serializeMultiplePages(parsed)
    : serializeSinglePage({
      pageSchema: parsed.pageSchemaForEachPage[0],
      customStyles: parsed.customStylesForEachPage[0],
      midiSettings: parsed.midiSettingsForEachPage[0],
      comments: parsed.commentsForEachPage[0]
    })

  await Promise.all([
    ...INPUTS.map(({ folder, field }) => fs.writeFile(
      `${SERIALIZER_TESTS}/${folder}/expected/${testName}.json`,
      JSON.stringify(isMultiplePages ? parsed[field] : parsed[field][0])
    )),
    fs.writeFile(`${SERIALIZER_TESTS}/msq/expected/${testName}.txt`, msqText)
  ])
}
