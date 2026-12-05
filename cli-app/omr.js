/**
 * `msq omr`: pictures of printed music, read as MSQ, one file a page.
 *
 *   msq omr page-1.png page-2.jpg --out build --name sonata
 *   msq omr                            (in a terminal: asks, see omr-interactive.js)
 *
 * A thin wrapper over translateFilesToMsqPageFiles (src/omr/node): the same
 * files, the same names, with the models from src/omr/model (npm run
 * omr:fetch-models) unless --models says where they are.
 */
import fs from 'node:fs'
import path from 'node:path'
import { setupOmrModels } from '#msq/api.js'
import { loadFontSources } from './fonts.js'
import translateFilesToMsqPageFiles from '#msq/omr/node/translateFilesToMsqPageFiles.js'
import { UsageError, InputOutputError } from './lib/errors.js'
import { accent, bold, heading, muted, success, warning } from './lib/colors.js'
import { write } from './report.js'
import { askForOmrPlan } from './omr-interactive.js'

const REPO_ROOT = path.resolve(import.meta.dirname, '..')
const FLAGS_WITH_VALUES = new Set([ '--out', '-o', '--name', '--model', '--models' ])
const BOOLEAN_FLAGS = new Set([ '--photo', '--no-text', '--all-pages', '--diagnostics', '--quiet', '-q', '--no-color', '--help', '-h' ])

export function omrHelpText () {
  const option = (flags, description) => `  ${accent(flags.padEnd(26))}${description}`
  return [
    '',
    heading('msq omr') + muted(' — read pictures of printed music as MSQ'),
    '',
    bold('USAGE'),
    '  msq omr <picture…> [options]       ' + muted('PNG or JPEG, one page each, in page order'),
    '  msq omr                            ' + muted('in a terminal: a few questions instead'),
    '',
    bold('OPTIONS'),
    option('-o, --out <folder>', 'where to write (default: current folder)'),
    option('--name <basename>', 'files are <basename>-page-01.msq… (default: the first picture\'s name)'),
    option('--all-pages', 'also <basename>.msq, every page in one text'),
    option('--diagnostics', 'also <basename>-page-01.omr.json…: what was read, how sure, what was repaired'),
    option('--photo', 'straighten the page and even out the light first (for a crooked scan; a phone photo usually reads better without it)'),
    option('--no-text', 'don\'t read the printed words (titles, tempo marks, lyrics): a little faster'),
    option('--model <2m|28m>', 'the detector (default: 2m)'),
    option('--models <folder>', 'where the models are (default: src/omr/model)'),
    option('-q, --quiet', 'only report problems'),
    option('--no-color', 'no ANSI colour (also honours NO_COLOR)'),
    '',
    muted('  The models come from: npm run omr:fetch-models'),
    muted('  A PDF is not read here: draw its pages as images first.'),
    ''
  ].join('\n')
}

export function parseOmrArgs (argv, { interactive = Boolean(process.stdin.isTTY && process.stdout.isTTY) } = {}) {
  const values = {}
  const pictures = []
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index]
    if (!arg.startsWith('-')) {
      pictures.push(arg)
      continue
    }
    const equals = arg.indexOf('=')
    const flag = equals === -1 ? arg : arg.slice(0, equals)
    if (FLAGS_WITH_VALUES.has(flag)) {
      const value = equals === -1 ? argv[++index] : arg.slice(equals + 1)
      if (value === undefined || value === '') {
        throw new UsageError(`${flag} needs a value`)
      }
      values[flag] = value
    } else if (BOOLEAN_FLAGS.has(flag) && equals === -1) {
      values[flag] = true
    } else {
      throw new UsageError(`unknown option "${arg}" for msq omr — run msq omr --help`)
    }
  }
  if (values['--help'] || values['-h']) {
    return { mode: 'help' }
  }
  const modelDir = values['--models'] ?? path.join(REPO_ROOT, 'src/omr/model')
  const quiet = Boolean(values['--quiet'] || values['-q'])
  // no pictures: the questions, where they can be asked
  if (pictures.length === 0) {
    if (interactive) {
      return { mode: 'interactive', modelDir, quiet }
    }
    throw new UsageError('msq omr needs at least one picture: msq omr page-1.png page-2.png')
  }
  const model = values['--model'] ?? '2m'
  if (![ '2m', '28m' ].includes(model)) {
    throw new UsageError(`--model is 2m or 28m, not "${model}"`)
  }
  return {
    mode: 'omr',
    pictures,
    out: values['--out'] ?? values['-o'] ?? '.',
    name: values['--name'] ?? path.parse(pictures[0]).name,
    model,
    modelDir,
    photo: Boolean(values['--photo']),
    text: !values['--no-text'],
    allPages: Boolean(values['--all-pages']),
    diagnostics: Boolean(values['--diagnostics']),
    quiet
  }
}

/**
 * `greet: false` when `msq`'s own questions led here and greeted already.
 */
export async function runOmr (argv, { greet = true } = {}) {
  const parsed = parseOmrArgs(argv)
  if (parsed.mode === 'help') {
    process.stdout.write(omrHelpText() + '\n')
    return
  }
  if (parsed.mode === 'interactive') {
    // no questions for a reading that can't happen
    checkModels(parsed.modelDir)
  }
  const options = parsed.mode === 'interactive'
    ? await askForOmrPlan({ modelDir: parsed.modelDir, quiet: parsed.quiet, greet })
    : parsed
  for (const picture of options.pictures) {
    if (!fs.existsSync(picture)) {
      throw new InputOutputError(`${picture}: no such file`)
    }
  }
  checkModels(options.modelDir)
  const omrModels = await setupOmrModels({ modelDir: options.modelDir, size: options.model, text: options.text })
  // to draw each page once, so its line width fits what MSQ draws
  const fontSources = await loadFontSources()
  let shownPage = 0
  const { pageFiles, allPagesPath } = await translateFilesToMsqPageFiles({
    inputPaths: options.pictures,
    outputDir: options.out,
    baseName: options.name,
    options: {
      omrModels,
      fontSources,
      preprocess: { orientation: options.photo, illumination: options.photo },
      writeAllPages: options.allPages,
      writeDiagnostics: options.diagnostics,
      onProgress: ({ page, pages }) => {
        if (!options.quiet && page !== shownPage) {
          shownPage = page
          write([ muted(`  reading page ${page} of ${pages}…`) ])
        }
      }
    }
  })
  if (!options.quiet) {
    write([
      '',
      success(`Wrote ${pageFiles.length} ${pageFiles.length === 1 ? 'page' : 'pages'}:`),
      ...pageFiles.map(({ msqPath, diagnosticsPath }) => `  ${msqPath}${diagnosticsPath ? muted(`  (${path.basename(diagnosticsPath)})`) : ''}`),
      ...(allPagesPath ? [ `  ${allPagesPath} ${muted('(all pages)')}` ] : []),
      '',
      warning('Read the comment at the top of each page: it lists the places to check.')
    ])
  }
}

function checkModels (modelDir) {
  if (!fs.existsSync(path.join(modelDir, 'onnx', 'manifest.json'))) {
    throw new InputOutputError(`no models in ${modelDir}: run npm run omr:fetch-models`)
  }
}
