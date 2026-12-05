#!/usr/bin/env node

/**
 * Download the recognition models into src/omr/model/onnx/, the runtime that
 * runs them into src/omr/model/onnxruntime-web/, and pdf.js, which draws PDF
 * pages in the browser, into src/omr/model/pdfjs/, and tesseract, the OCR that
 * reads printed words, with its English model, into src/omr/model/tesseract/.
 *
 *   npm run omr:fetch-models                      the 2m detector, the default
 *   npm run omr:fetch-models -- --detector 28m    the 28m detector
 *   npm run omr:fetch-models -- --detector both   both
 *
 * What is downloaded is pinned in src/omr/omrModelSources.js: one Hugging Face
 * revision, and a SHA-256 and a size for every file. A file is used only when
 * both match, so a download cut short, a mirror that moved or a corrupted file
 * stops the script instead of reaching the recognizer.
 *
 * It can be run again at any time:
 *
 *   - a file that is already there and matches its pin is not downloaded again;
 *   - a download that was cut short resumes from where it stopped, from the
 *     `.part` file beside it, when the server allows it, and starts over when
 *     it does not;
 *   - a file that is there but does not match is downloaded again.
 *
 * At the end it writes onnx/manifest.json: the repository, the revision, the
 * detector sizes present and every file with its SHA-256. The recognizer reports
 * it back with its results, so a result can always be traced to its models.
 *
 * Node.js 22 or newer: it needs nothing but `fetch` and `node:` modules.
 */

import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

import OMR_MODEL_SOURCES from '#msq/omr/omrModelSources.js'

const MODEL_DIR = 'src/omr/model'
const OUT_DIR = path.join(MODEL_DIR, 'onnx')
const DETECTORS = { '2m': [ '2m' ], '28m': [ '28m' ], both: [ '2m', '28m' ] }

const detectorArgument = argumentValue('--detector') || '2m'
if (!DETECTORS[detectorArgument]) {
  throw new Error(`--detector is 2m, 28m or both, not "${detectorArgument}"`)
}

/*
  A detector downloaded before stays: asking for one size does not remove the
  other, so the manifest lists every size that is complete on disk.
*/
const wanted = [
  ...OMR_MODEL_SOURCES.files.shared,
  ...DETECTORS[detectorArgument].flatMap((size) => OMR_MODEL_SOURCES.files[size])
]

await fsp.mkdir(OUT_DIR, { recursive: true })
const huggingFaceUrl = (file) =>
  `https://huggingface.co/${OMR_MODEL_SOURCES.repository}/resolve/${OMR_MODEL_SOURCES.revision}/${file.name}`

const total = wanted.reduce((sum, file) => sum + file.size, 0)
process.stdout.write(
  `Models from ${OMR_MODEL_SOURCES.repository} @ ${OMR_MODEL_SOURCES.revision.slice(0, 12)}` +
  ` (${OMR_MODEL_SOURCES.license}), detector ${detectorArgument}: ` +
  `${wanted.length} files, ${megabytes(total)}\n`
)

for (const file of wanted) {
  await fetchFile(file, OUT_DIR, huggingFaceUrl(file))
}

const { runtime, pdfjs, tesseract } = OMR_MODEL_SOURCES
for (const library of [ runtime, pdfjs, tesseract ]) {
  process.stdout.write(`${library.name} ${library.version} (${library.license})\n`)
  const libraryDir = path.join(MODEL_DIR, library.folder)
  await fsp.mkdir(libraryDir, { recursive: true })
  for (const file of library.files) {
    await fetchFile(file, libraryDir, file.url)
  }
}

const present = []
for (const size of Object.keys(OMR_MODEL_SOURCES.files).filter((one) => one !== 'shared')) {
  const complete = await Promise.all(OMR_MODEL_SOURCES.files[size].map((file) => isInPlace(file)))
  if (complete.every(Boolean)) {
    present.push(size)
  }
}
const manifest = {
  repository: OMR_MODEL_SOURCES.repository,
  revision: OMR_MODEL_SOURCES.revision,
  license: OMR_MODEL_SOURCES.license,
  upstream: OMR_MODEL_SOURCES.upstream,
  detectors: present,
  runtime: { name: runtime.name, version: runtime.version, license: runtime.license },
  pdfjs: { name: pdfjs.name, version: pdfjs.version, license: pdfjs.license },
  tesseract: { name: tesseract.name, version: tesseract.version, license: tesseract.license },
  files: [
    ...OMR_MODEL_SOURCES.files.shared,
    ...present.flatMap((size) => OMR_MODEL_SOURCES.files[size])
  ].map(({ name, size, sha256 }) => ({ name, size, sha256 })),
  fetchedAt: new Date().toISOString()
}
await fsp.writeFile(path.join(OUT_DIR, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)
process.stdout.write(`Done. Detectors on disk: ${present.join(', ')}. Manifest: ${OUT_DIR}/manifest.json\n`)

/**
 * One file: kept when it already matches its pin, otherwise downloaded (or
 * resumed) into `<name>.part`, checked, and only then put in place.
 */
async function fetchFile (file, dir, url) {
  const target = path.join(dir, file.name)
  if (await isInPlace(file, dir)) {
    process.stdout.write(`  ${file.name}: already there (${megabytes(file.size)})\n`)
    return
  }
  const partial = `${target}.part`

  let from = fs.existsSync(partial) ? fs.statSync(partial).size : 0
  if (from >= file.size) {
    // Whatever is there is already too long to be a beginning of the file.
    from = 0
  }
  const response = await fetch(url, { headers: from > 0 ? { Range: `bytes=${from}-` } : {} })
  if (!response.ok) {
    throw new Error(`${file.name}: ${url} answered ${response.status} ${response.statusText}`)
  }
  // 206 is the rest of the file; 200 is all of it, when the server ignored the range.
  const resuming = response.status === 206 && from > 0
  process.stdout.write(
    `  ${file.name}: ${resuming ? `resuming at ${megabytes(from)} of` : 'downloading'} ${megabytes(file.size)}\n`
  )
  await pipeline(
    Readable.fromWeb(response.body),
    fs.createWriteStream(partial, { flags: resuming ? 'a' : 'w' })
  )

  const { size, sha256 } = await describeFile(partial)
  if (size !== file.size || sha256 !== file.sha256) {
    await fsp.rm(partial, { force: true })
    throw new Error(
      `${file.name} does not match its pin: got ${size} bytes, sha256 ${sha256}; ` +
      `expected ${file.size} bytes, sha256 ${file.sha256}. Run the script again; ` +
      'if it keeps failing, the pin in src/omr/omrModelSources.js and the source disagree.'
    )
  }
  await fsp.rename(partial, target)
}

/**
 * Whether a file is on disk and matches its pin. The size is checked first, so
 * a missing or partial file costs no hashing.
 */
async function isInPlace (file, dir = OUT_DIR) {
  const target = path.join(dir, file.name)
  if (!fs.existsSync(target) || fs.statSync(target).size !== file.size) {
    return false
  }
  return (await describeFile(target)).sha256 === file.sha256
}

async function describeFile (filePath) {
  const hash = crypto.createHash('sha256')
  await pipeline(fs.createReadStream(filePath), hash)
  return { size: fs.statSync(filePath).size, sha256: hash.digest('hex') }
}

function megabytes (bytes) {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function argumentValue (name) {
  const index = process.argv.indexOf(name)
  if (index !== -1) {
    return process.argv[index + 1]
  }
  const inline = process.argv.find((argument) => argument.startsWith(`${name}=`))
  return inline ? inline.slice(name.length + 1) : null
}
