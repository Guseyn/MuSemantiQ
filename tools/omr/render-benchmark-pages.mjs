/**
 * The generated half of the OMR benchmark: pages whose music is known
 * exactly, because MSQ drew them.
 *
 * Each visual test named below is drawn as SVG by the engine (Bravura), and
 * the SVG is turned into pictures in headless Chrome, because Node has no
 * canvas:
 *
 *   <name>.png       the page as drawn, on white, at twice the SVG's size
 *   <name>-scan.jpg  the same page as a scanner might give it: turned by 1°,
 *                    a little blurred, with grain (from a fixed seed), and
 *                    saved as a JPEG of quality 0.8
 *
 * beside a copy of the MSQ it was drawn from (<name>.msq), which is the truth
 * the benchmark compares a reading with, and manifest.json, which lists them
 * with the Chrome version that drew them. All go to
 * test/omr-tests/benchmark/generated/ and are committed, so the benchmark
 * itself needs no browser.
 *
 *   node tools/omr/render-benchmark-pages.mjs [--chrome <path to Chrome>] [--set=text]
 *
 * With --set=text it draws the pages with printed words instead (titles,
 * instrument titles, tempo marks, lyrics, text labels), the benchmark of the
 * OCR, into test/omr-tests/benchmark/generated-text/. A page is a visual test,
 * or, when there is one of that name, a page written for the benchmark in
 * test/omr-tests/benchmark/sources/.
 *
 * With --set=visual it draws every visual test (test/visual-tests/bravura/msq/),
 * all of them, as PNG only, into test/omr-tests/benchmark/visual/, which git
 * ignores: they are many, and quick to draw again. Those whose MSQ has errors
 * on purpose (`error-*`) are left out. The benchmark measures them as the set
 * `visual` when they are there.
 *
 * Run it again only when the list changes or the engine draws differently.
 * Chrome is found at its usual place on macOS unless --chrome says otherwise.
 */

import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

import {
  setupFonts,
  supportedFontNamesFrom,
  generateIntermediateStructuresForSinglePage,
  generateStylesForSinglePage,
  generateSvgForSinglePage
} from '#msq/api.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const TEXT_SET = process.argv.includes('--set=text')
const VISUAL_SET = process.argv.includes('--set=visual')
const VISUAL_DIR = path.join(ROOT, 'test', 'visual-tests', 'bravura', 'msq')
const OUT_DIR = path.join(ROOT, 'test', 'omr-tests', 'benchmark', TEXT_SET ? 'generated-text' : (VISUAL_SET ? 'visual' : 'generated'))
const PORT = 9334

// Printed music of the kinds recognition reads; tests about text, colour,
// ghost units or similes are left out, because it doesn't read those.
const TESTS = [
  'score-two-part-invention',
  'score-broken-spans',
  'chords-basics',
  'chords-accidentals-stacking',
  'chords-with-ties',
  'connection-slurs',
  'connection-ties',
  'pitch-accidentals',
  'pitch-clefs',
  'pitch-key-signatures-flats',
  'pitch-key-signatures-sharps',
  'pitch-mid-measure-clef',
  'rhythm-beams',
  'rhythm-dots',
  'rhythm-durations',
  'rhythm-rests',
  'rhythm-tuplets',
  'rhythm-time-signatures',
  'rhythm-grace-units',
  'structure-voices',
  'structure-repeat-signs',
  'structure-voltas',
  'expression-dynamics',
  'articulation-marks'
]

// Printed words, for the OCR: titles, instrument titles, tempo marks, lyrics, labels.
const TEXT_TESTS = [
  'score-song-with-lyrics',
  'layout-lyrics',
  'layout-lyrics-verses',
  'expression-tempo',
  'layout-instrument-titles',
  'expression-pedal-text-and-corrections',
  'structure-measure-rests',
  'structure-measure-rest-forms',
  'expression-metronome-mark',
  'omr-metronome-marks'
]

function chromePathFromArgs (args) {
  const index = args.indexOf('--chrome')
  return index >= 0 ? args[index + 1] : '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function openChrome (chromePath, profileDir) {
  const proc = spawn(chromePath, [
    '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profileDir}`,
    '--no-first-run', '--force-device-scale-factor=1', 'about:blank'
  ], { stdio: 'ignore' })
  let target
  for (let attempt = 0; attempt < 50 && !target; attempt++) {
    await sleep(300)
    try {
      target = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === 'page')
    } catch {}
  }
  if (!target) {
    proc.kill()
    throw new Error(`Chrome did not start from ${chromePath}`)
  }
  const version = (await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).Browser
  const ws = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((resolve) => { ws.onopen = resolve })
  let lastId = 0
  const waiting = new Map()
  ws.onmessage = (event) => {
    const message = JSON.parse(event.data)
    if (message.id && waiting.has(message.id)) {
      waiting.get(message.id)(message)
      waiting.delete(message.id)
    }
  }
  const call = (method, params = {}) => new Promise((resolve) => {
    const id = ++lastId
    waiting.set(id, resolve)
    ws.send(JSON.stringify({ id, method, params }))
  })
  const exited = new Promise((resolve) => proc.once('exit', resolve))
  const close = async () => {
    ws.close()
    proc.kill()
    await exited
  }
  return { version, call, close }
}

// Runs in the page: the SVG drawn on a white canvas, as a PNG and as a scan.
/* global Image, document */
const RASTERIZE = String(async function rasterize (svgText, scale) {
  const blob = new Blob([ svgText ], { type: 'image/svg+xml' })
  const url = URL.createObjectURL(blob)
  const image = new Image()
  image.src = url
  await image.decode()
  const width = Math.round(image.naturalWidth * scale)
  const height = Math.round(image.naturalHeight * scale)

  const clean = document.createElement('canvas')
  clean.width = width
  clean.height = height
  const cleanContext = clean.getContext('2d')
  cleanContext.fillStyle = 'white'
  cleanContext.fillRect(0, 0, width, height)
  cleanContext.drawImage(image, 0, 0, width, height)

  const scan = document.createElement('canvas')
  scan.width = width
  scan.height = height
  const scanContext = scan.getContext('2d')
  scanContext.fillStyle = 'white'
  scanContext.fillRect(0, 0, width, height)
  scanContext.translate(width / 2, height / 2)
  scanContext.rotate(Math.PI / 180)
  scanContext.translate(-width / 2, -height / 2)
  scanContext.filter = 'blur(0.6px)'
  scanContext.drawImage(clean, 0, 0)
  const pixels = scanContext.getImageData(0, 0, width, height)
  let seed = 12345
  const random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }
  for (let index = 0; index < pixels.data.length; index += 4) {
    const grain = (random() + random() + random() - 1.5) * 24
    for (let channel = 0; channel < 3; channel++) {
      pixels.data[index + channel] = Math.max(0, Math.min(255, pixels.data[index + channel] + grain))
    }
  }
  scanContext.putImageData(pixels, 0, 0)
  URL.revokeObjectURL(url)
  return {
    png: clean.toDataURL('image/png').split(',')[1],
    jpg: scan.toDataURL('image/jpeg', 0.8).split(',')[1],
    width,
    height
  }
})

const font = (...parts) => path.join(ROOT, 'src', 'drawer', 'font', ...parts)
const supportedFontSources = await setupFonts({
  'chord-letters': { 'gentium plus': font('chord-letters', 'GentiumPlus-Regular.ttf') },
  'text': {
    'noto-serif': { 'regular': font('text', 'NotoSerif-Regular.ttf'), 'bold': font('text', 'NotoSerif-Bold.ttf') }
  },
  'music': { 'bravura': { 'font': font('music', 'Bravura.otf'), 'js': '#msq/drawer/font/music-js/bravura.js' } }
})
const supportedFontNames = supportedFontNamesFrom(supportedFontSources)

const profileDir = fs.mkdtempSync(path.join(fs.realpathSync(process.env.TMPDIR || '/tmp'), 'msq-render-'))
const chrome = await openChrome(chromePathFromArgs(process.argv.slice(2)), profileDir)
fs.mkdirSync(OUT_DIR, { recursive: true })
const pages = []
try {
  const names = VISUAL_SET
    ? fs.readdirSync(VISUAL_DIR).filter((file) => file.endsWith('.txt') && !file.startsWith('error-')).map((file) => file.slice(0, -4)).sort()
    : (TEXT_SET ? TEXT_TESTS : TESTS)
  for (const name of names) {
    // a page written for the benchmark, or else a visual test
    const own = path.join(ROOT, 'test', 'omr-tests', 'benchmark', 'sources', `${name}.txt`)
    const pageText = fs.readFileSync(fs.existsSync(own) ? own : path.join(ROOT, 'test', 'visual-tests', 'bravura', 'msq', `${name}.txt`), 'utf-8')
    const { pageSchema, customStyles, errors } = generateIntermediateStructuresForSinglePage({ pageText, supportedFontNames })
    if (errors.length > 0) {
      if (VISUAL_SET) {
        console.log(`[render-benchmark-pages] ${name}: left out, its MSQ has errors`)
        continue
      }
      throw new Error(`${name} has errors: ${errors.join('; ')}`)
    }
    const svg = generateSvgForSinglePage({
      pageSchema,
      pageStyles: generateStylesForSinglePage({ customStyles, supportedFontSources })
    })
    const reply = await chrome.call('Runtime.evaluate', {
      expression: `(${RASTERIZE})(${JSON.stringify(svg)}, 2)`,
      awaitPromise: true,
      returnByValue: true
    })
    const result = reply.result?.result?.value
    if (!result) {
      throw new Error(`${name}: Chrome could not draw it: ${JSON.stringify(reply.result?.exceptionDetails ?? reply.error)}`)
    }
    fs.writeFileSync(path.join(OUT_DIR, `${name}.msq`), pageText)
    fs.writeFileSync(path.join(OUT_DIR, `${name}.png`), Buffer.from(result.png, 'base64'))
    if (!VISUAL_SET) {
      fs.writeFileSync(path.join(OUT_DIR, `${name}-scan.jpg`), Buffer.from(result.jpg, 'base64'))
    }
    pages.push({ name, width: result.width, height: result.height })
    console.log(`[render-benchmark-pages] ${name}: ${result.width}×${result.height}`)
  }
} finally {
  await chrome.close()
  fs.rmSync(profileDir, { recursive: true, force: true })
}
fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify({
  drawnWith: 'Bravura, at twice the size of the SVG',
  scan: 'turned by 1°, blur 0.6 px, grain from seed 12345, JPEG quality 0.8',
  chrome: chrome.version,
  pages
}, null, 2) + '\n')
console.log(`[render-benchmark-pages] wrote ${pages.length} pages to ${path.relative(ROOT, OUT_DIR)}`)
