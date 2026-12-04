/**
 * The upstream reference for the front end: what MusicOCR's detector and
 * front end find on a page (detections, staves, systems, bars), as JSON, so
 * that the port in src/omr/detector and src/omr/frontEnd can be checked
 * against the code it came from.
 *
 * Like dump-musicocr-tap.mjs, it runs inside a checkout of MusicOCR at the
 * commit pinned in src/omr/omrModelSources.js (no patch is needed here):
 *
 *   git clone https://github.com/pauldubois98/OpticalMusicRecognition musicocr
 *   cd musicocr && git checkout 75d48c9e6c3e5be8014cb8bdd991581eec5820b1
 *   npm install pngjs@7
 *   cp <MuSemantiQ>/tools/omr/dump-musicocr-layout.mjs scripts/
 *   node scripts/dump-musicocr-layout.mjs <MuSemantiQ> \
 *     test_images/Rondo-MuzioClementi-0.png test_images/Rondo-MuzioClementi-1.png test_images/Rondo-MuzioClementi-2.png
 *
 * It reads the models from <MuSemantiQ>/src/omr/model/onnx (the 2m detector)
 * and runs them with the onnxruntime-web fetched beside them, on one thread,
 * as the tests do: the two ONNX runtimes agree only to about 1e-6, which is
 * enough to swap two detections of equal rounded confidence. With the same
 * runtime, the port gives these files byte for byte. It writes <MuSemantiQ>/test/omr-tests/layouts/expected/<name>.json, described
 * by test/omr-tests/describePageLayout.js, the function the test uses on the
 * port. It is deterministic: two runs give the same bytes.
 */

import { mkdirSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { detectPage } from '../src/pipeline/copisteria/detect.js'
import { dropFingerings } from '../src/pipeline/copisteria/fingerings.js'
import { build } from '../src/pipeline/copisteria/front.js'
import { readFileSync } from 'node:fs'
import { createModels, META_FILE, modelFiles } from '../src/pipeline/copisteria/runtime.js'
import { rgbaToGray } from '../src/pipeline/copisteria/image.js'
import { PNG } from 'pngjs'

const [ msq, ...images ] = process.argv.slice(2)
const { default: describePageLayout } = await import(join(msq, 'test/omr-tests/describePageLayout.js'))
const outDir = join(msq, 'test/omr-tests/layouts/expected')
mkdirSync(outDir, { recursive: true })
const modelDir = join(msq, 'src/omr/model/onnx')
const runtimeDir = join(msq, 'src/omr/model/onnxruntime-web/')
const ort = await import(join(runtimeDir, 'ort.wasm.min.js'))
ort.env.wasm.wasmPaths = { mjs: join(runtimeDir, 'ort-wasm-simd-threaded.js'), wasm: join(runtimeDir, 'ort-wasm-simd-threaded.wasm') }
ort.env.wasm.numThreads = 1
const metaFile = JSON.parse(readFileSync(join(modelDir, META_FILE), 'utf8'))
const meta = { ...metaFile, detector: metaFile.detectors['2m'], size: '2m' }
const sessions = {}
for (const [ role, name ] of Object.entries(modelFiles('2m'))) {
  sessions[role] = await ort.InferenceSession.create(new Uint8Array(readFileSync(join(modelDir, name))))
}
const models = createModels(ort, sessions, meta)
const loadGrayPng = (file) => {
  const png = PNG.sync.read(readFileSync(file))
  return { gray: rgbaToGray(png.data, png.width, png.height), width: png.width, height: png.height }
}

for (const image of images) {
  const page = loadGrayPng(image)
  const gray = { data: page.gray, width: page.width, height: page.height }
  const detected = await detectPage(page.gray, page.width, page.height, models, meta, {})
  const detections = dropFingerings(detected.dets)
  const layout = build(detections, page.width, page.height, { gray, linksModel: meta.links })
  const described = describePageLayout({ detections, imgsz: detected.imgsz, ink: detected.ink, linksModel: meta.links, layout })
  writeFileSync(join(outDir, `${basename(image, '.png')}.json`), `${JSON.stringify(described)}\n`)
  process.stdout.write(`${basename(image)}: ${detections.length} detections, ${layout.staves.length} staves\n`)
}
