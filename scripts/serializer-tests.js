#!/usr/bin/env node

/**
 * Serializer tests: a parsed page, written back out, parses to the same page.
 *
 * Every test is four static input files — the page schema, the custom styles,
 * the midi settings and the comments, exactly as the parser produces them — and
 * one expected output file, the MSQ source they should be written back as.
 *
 * A test of several pages stores each of the four inputs as an array with one
 * entry per page; a page schema that is an array is what marks it. Its pages are
 * written back as one document, joined at the page delimiter, and parsed back
 * page by page. A single page schema is an object, so the two never mix up.
 *
 * The comparisons ignore the order of keys inside objects: the parser builds a
 * unit's keys in the order its commands happened to come, and the serializer
 * writes them in one normalised order, so the same page can come back with its
 * keys shuffled. Values, array order and everything else still have to match.
 *
 * A run does two things with them:
 *
 *   1. serializes the inputs and compares the text against `msq/expected`,
 *      which pins the wording down so a change to it has to be looked at;
 *   2. parses that text back and compares all four results against the inputs
 *      it started from, which is what makes it a round trip rather than a
 *      snapshot.
 *
 * A test named `schema-only-…` starts from a page schema written by hand rather
 * than by the parser: the kind a recognizer or an importer hands over, holding
 * what the parser never makes (see the header of `serialize.js` for what is
 * written for each such case). Its page schema cannot come back as it was — the
 * parser fills in what it left out — so for it the second check is different:
 *
 *   - the page schema has to pass `validatePageSchema` before it is written;
 *   - the page it parses back to has to be an ordinary parsed page: written
 *     out and parsed once more, it comes back the same. The other three inputs
 *     still have to come back exactly as they were.
 *
 * Whatever a run produces is written to the matching `actual` folder, so a
 * failure can be diffed and, once it is the intended output, adopted by copying
 * over the expected one.
 *
 *   node scripts/serializer-tests.js              run them all
 *   node scripts/serializer-tests.js --only=slur  run the ones whose name matches
 */

import fs from 'fs/promises'
import path from 'path'
import assert from 'assert'

import {
  setupFonts,
  supportedFontNamesFrom,
  generateIntermediateStructuresForMultiplePages
} from '#msq/api.js'
import serialize from '#msq/language/serializer/serialize.js'
import serializeMultiplePages from '#msq/language/serializer/serializeMultiplePages.js'
import PAGE_DELIMITER from '#msq/language/pageDelimiter.js'
import validatePageSchema from '#msq/language/schema/validatePageSchema.js'

const ROOT = 'test/serializer-tests'
const SCHEMA_ONLY_PREFIX = 'schema-only-'

/*
  The four inputs, each named by the folder holding it and the field of the parse
  it has to come back as.
*/
const INPUTS = [
  { folder: 'page-schema', field: 'pageSchemaForEachPage' },
  { folder: 'custom-styles', field: 'customStylesForEachPage' },
  { folder: 'midi-settings', field: 'midiSettingsForEachPage' },
  { folder: 'comments', field: 'commentsForEachPage' }
]

/*
  JSON with the keys of every object sorted, so that two structures that differ
  only in the order their keys were added compare equal.
*/
const canonicalJson = (value) => JSON.stringify(value, (key, nested) =>
  nested && typeof nested === 'object' && !Array.isArray(nested)
    ? Object.fromEntries(Object.keys(nested).sort().map((name) => [ name, nested[name] ]))
    : nested
)

const green = (text) => `\x1b[32m${text}\x1b[0m`
const red = (text) => `\x1b[31m${text}\x1b[0m`

const only = process.argv.find((argument) => argument.startsWith('--only='))
const pattern = only ? only.slice('--only='.length) : null

/*
  The two fonts that are properly set up, named rather than left to the defaults —
  which reach for all four, and so made this suite depend on font files nothing
  here engraves with.
*/
const supportedFontSources = await setupFonts({
  'chord-letters': {
    'gentium plus': './src/drawer/font/chord-letters/GentiumPlus-Regular.ttf',
    'gothic a1': './src/drawer/font/chord-letters/GothicA1-Regular.ttf'
  },
  'text': {
    'noto-serif': {
      'regular': './src/drawer/font/text/NotoSerif-Regular.ttf',
      'bold': './src/drawer/font/text/NotoSerif-Bold.ttf'
    },
    'noto-sans': {
      'regular': './src/drawer/font/text/NotoSans-Regular.ttf',
      'bold': './src/drawer/font/text/NotoSans-Bold.ttf'
    }
  },
  'music': {
    'bravura': {
      'font': './src/drawer/font/music/Bravura.otf',
      'js': '#msq/drawer/font/music-js/bravura.js'
    },
    'leland': {
      'font': './src/drawer/font/music/Leland.otf',
      'js': '#msq/drawer/font/music-js/leland.js'
    }
  }
})
const supportedFontNames = supportedFontNamesFrom(supportedFontSources)

const testNames = (await fs.readdir(`${ROOT}/page-schema/expected`))
  .filter((file) => file.endsWith('.json'))
  .map((file) => path.basename(file, '.json'))
  .filter((name) => !pattern || name.includes(pattern))
  .sort()

const listOfFailedTests = []
const listOfPassedTests = []

console.time('Total time spent for serializer tests')

for (const testName of testNames) {
  let msqText = ''
  let testType

  try {
    testType = 'reading input files'
    const inputs = await Promise.all(
      INPUTS.map(({ folder }) => fs.readFile(`${ROOT}/${folder}/expected/${testName}.json`, 'utf-8'))
    )
    const parsedInputs = inputs.map(JSON.parse)
    const [ pageSchema, customStyles, midiSettings, comments ] = parsedInputs
    const isMultiplePages = Array.isArray(pageSchema)
    const isSchemaOnly = testName.startsWith(SCHEMA_ONLY_PREFIX)

    if (isSchemaOnly) {
      testType = 'valid page schema'
      for (const page of isMultiplePages ? pageSchema : [ pageSchema ]) {
        const validation = validatePageSchema(page)
        assert.ok(validation.valid, `${red('Failed')} for "${testName}" test: ${validation.errors}`)
      }
      process.stdout.write(`"${testName}" ${green('passed')} for ${testType}\n`)
    }

    const serializeInputs = (pages, ...rest) => isMultiplePages
      ? serializeMultiplePages(pages, ...rest)
      : serialize(pages, ...rest)

    msqText = serializeInputs(pageSchema, customStyles, midiSettings, comments)
    await fs.writeFile(`${ROOT}/msq/actual/${testName}.txt`, msqText)

    testType = 'msq'
    const expectedMsqText = await fs.readFile(`${ROOT}/msq/expected/${testName}.txt`, 'utf-8')
    assert.strictEqual(msqText, expectedMsqText, `${red('Failed')} for "${testName}" test`)
    process.stdout.write(`"${testName}" ${green('passed')} for ${testType}\n`)

    const parsed = generateIntermediateStructuresForMultiplePages({
      multiplePagesText: isMultiplePages ? msqText.split(PAGE_DELIMITER) : [ msqText ],
      supportedFontNames
    })

    /*
      Everything the run produced is written out before anything is asserted, so a
      failing test leaves a complete set of actual files to diff against.
    */
    const producedValues = INPUTS.map(({ field }) =>
      isMultiplePages ? parsed[field] : (parsed[field][0] ?? null)
    )
    const produced = producedValues.map((value) => JSON.stringify(value))
    await Promise.all(
      INPUTS.map(({ folder }, index) =>
        fs.writeFile(`${ROOT}/${folder}/actual/${testName}.json`, produced[index])
      )
    )

    testType = 'errors'
    assert.deepStrictEqual(
      parsed.errorsForEachPage.flat(),
      [],
      `${red('Failed')} for "${testName}" test`
    )
    process.stdout.write(`"${testName}" ${green('passed')} for ${testType}\n`)

    for (const [ index, { folder } ] of INPUTS.entries()) {
      testType = folder
      if (isSchemaOnly && folder === 'page-schema') {
        testType = 'page-schema parsed back, written and parsed again'
        const writtenAgain = serializeInputs(producedValues[0], customStyles, midiSettings, comments)
        const parsedAgain = generateIntermediateStructuresForMultiplePages({
          multiplePagesText: isMultiplePages ? writtenAgain.split(PAGE_DELIMITER) : [ writtenAgain ],
          supportedFontNames
        }).pageSchemaForEachPage
        assert.strictEqual(
          canonicalJson(isMultiplePages ? parsedAgain : parsedAgain[0]),
          canonicalJson(producedValues[0]),
          `${red('Failed')} for "${testName}" test`
        )
        process.stdout.write(`"${testName}" ${green('passed')} for ${testType}\n`)
        continue
      }
      assert.strictEqual(
        canonicalJson(producedValues[index]),
        canonicalJson(parsedInputs[index]),
        `${red('Failed')} for "${testName}" test`
      )
      process.stdout.write(`"${testName}" ${green('passed')} for ${testType}\n`)
    }

    process.stdout.write('\n')
    listOfPassedTests.push({ name: testName })
  } catch (error) {
    process.stdout.write(`"${testName}" ${red('failed')} for ${testType}\n\n`)
    listOfFailedTests.push({ name: testName, testType })
  }
}

console.timeEnd('Total time spent for serializer tests')

await fs.writeFile(`${ROOT}/list-of-failed-tests.json`, JSON.stringify(listOfFailedTests))
await fs.writeFile(`${ROOT}/list-of-passed-tests.json`, JSON.stringify(listOfPassedTests))

if (listOfFailedTests.length > 0) {
  throw new Error(
    `There are (${listOfFailedTests.length}) failed serializer tests ` +
    `out of ${testNames.length}.\n\n`
  )
} else {
  process.stdout.write(`All ${testNames.length} serializer tests passed.\n\n`)
}
