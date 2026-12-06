/**
 * `msq omr`'s questions: what `msq omr` with no pictures asks in a terminal,
 * and what `msq`'s own questions go on to when you choose to read pictures.
 *
 * The answers make the same options `parseOmrArgs` makes from flags, so both
 * end in the same reading. A question with only one sensible answer is not
 * asked: the 28m detector is offered only when it was downloaded.
 */
import fs from 'node:fs'
import path from 'node:path'
import { stat, readdir } from 'node:fs/promises'
import { select } from './lib/select.js'
import { textInput } from './lib/text-input.js'
import { requireInteractive } from './lib/session.js'
import { resolveTypedPath } from './lib/path-complete.js'
import { muted, heading } from './lib/colors.js'
import { write } from './report.js'

const PICTURE = /\.(png|jpe?g)$/i

/**
 * @param {Object} given
 * @param {string} given.modelDir where the models are
 * @param {boolean} [given.quiet]
 * @param {boolean} [given.greet] print the heading (not when `msq` greeted already)
 * @returns {Promise<Object>} options, as `parseOmrArgs` gives them
 */
export async function askForOmrPlan({ modelDir, quiet = false, greet = true }) {
  requireInteractive()
  if (greet) {
    process.stdout.write(
      '\n' + heading('msq omr') + muted(' — pictures of printed music, read as MSQ') + '\n\n'
    )
  }

  const pictures = await askForPictures()
  if (pictures.length > 1) {
    write([ muted(`  ${pictures.length} pages, in this order: ${pictures.map((picture) => path.basename(picture)).join(', ')}`), '' ])
  }

  const detectors = downloadedDetectors(modelDir)
  const model = detectors.includes('28m')
    ? await select({
      message: 'Which detector?',
      choices: [
        { label: '2m', value: '2m', hint: 'a few seconds a page; reads as well on the whole' },
        { label: '28m', value: '28m', hint: 'about 8 times slower; better on some pages, worse on others' }
      ]
    })
    : '2m'

  const photo = await select({
    message: 'Is the page crooked or unevenly lit?',
    choices: [
      { label: 'No, read it as it is', value: false, hint: 'a phone photo usually reads better so' },
      { label: 'Yes, straighten it and even out the light first', value: true, hint: 'for a crooked scan' }
    ]
  })

  const text = await select({
    message: 'Read the printed words too?',
    choices: [
      { label: 'Yes', value: true, hint: 'titles, tempo and metronome marks, lyrics, fingerings' },
      { label: 'No', value: false, hint: 'only the music: a little faster' }
    ]
  })

  const files = await select({
    message: 'Which files?',
    choices: [
      { label: 'A file for each page', value: { allPages: false, diagnostics: false }, hint: '<name>-page-01.msq…' },
      { label: 'And all the pages in one file', value: { allPages: true, diagnostics: false }, hint: 'also <name>.msq' },
      { label: 'And what was read, how sure, what was repaired', value: { allPages: true, diagnostics: true }, hint: 'also <name>-page-01.omr.json…' }
    ],
    initialIndex: pictures.length > 1 ? 1 : 0
  })

  const suggestedName = path.parse(pictures[0]).name
  const name = await textInput({
    message: 'Name of the files',
    hint: `Enter alone keeps "${suggestedName}"`,
    validate: (value) => /[/\\]/.test(value) ? 'a name, not a path: the folder comes next' : undefined
  })

  const out = await textInput({
    message: 'Where should the files go?',
    hint: 'a folder — Tab completes, Enter alone uses the current folder',
    completePaths: true
  })

  return {
    mode: 'omr',
    pictures,
    out: resolveTypedPath(out) || '.',
    name: name.trim() || suggestedName,
    model,
    modelDir,
    photo,
    text,
    allPages: files.allPages,
    diagnostics: files.diagnostics,
    quiet
  }
}

/*
  A picture, or a folder of them (its PNG and JPEG files, by name, so
  page-2 comes before page-10); then more, one at a time, until Enter alone.
*/
async function askForPictures() {
  const pictures = []
  for (;;) {
    const first = pictures.length === 0
    const answer = await textInput({
      message: first ? 'The picture of the page, or a folder of pages' : 'Another page',
      hint: first
        ? 'PNG or JPEG — Tab completes; a folder gives its pictures by name'
        : 'Tab completes — Enter alone reads the pages so far',
      completePaths: true,
      validate: async (value) => {
        if (value.trim() === '') {
          return first ? 'a picture or a folder is needed' : undefined
        }
        try {
          const found = await stat(resolveTypedPath(value))
          if (found.isDirectory()) {
            return (await picturesInFolder(resolveTypedPath(value))).length > 0 ? undefined : 'no PNG or JPEG in this folder'
          }
          return PICTURE.test(value.trim()) ? undefined : 'a PNG or JPEG (a PDF: draw its pages as images first)'
        } catch {
          return 'no such file or folder'
        }
      }
    })
    if (answer.trim() === '') {
      return pictures
    }
    const resolved = resolveTypedPath(answer)
    const found = await stat(resolved)
    if (found.isDirectory()) {
      return [ ...pictures, ...await picturesInFolder(resolved) ]
    }
    pictures.push(resolved)
  }
}

async function picturesInFolder(folder) {
  const names = (await readdir(folder)).filter((name) => PICTURE.test(name))
  return names
    .sort((one, other) => one.localeCompare(other, undefined, { numeric: true }))
    .map((name) => path.join(folder, name))
}

function downloadedDetectors(modelDir) {
  try {
    const manifest = JSON.parse(fs.readFileSync(path.join(modelDir, 'onnx', 'manifest.json'), 'utf-8'))
    return manifest.detectors || [ '2m' ]
  } catch {
    return []
  }
}
