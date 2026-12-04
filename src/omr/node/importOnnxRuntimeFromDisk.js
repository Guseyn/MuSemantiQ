'use strict'

/**
 * Node only: onnxruntime-web, as `npm run omr:fetch-models` puts it in
 * `src/omr/model/onnxruntime-web/`, ready to open sessions.
 *
 * The same runtime runs in the browser and here, so the tests run the networks
 * as a page will. It runs on one thread: the result then never depends on how
 * work is split between threads, and it is the same on every run, which the
 * tests compare byte for byte.
 *
 * `modelDir` is `src/omr/model` unless given. Throws, saying what to run, when
 * the runtime has not been fetched.
 */

import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

import OMR_MODEL_SOURCES from '#msq/omr/omrModelSources.js'

export default async function importOnnxRuntimeFromDisk ({ modelDir = 'src/omr/model' } = {}) {
  const runtimeDir = path.resolve(modelDir, OMR_MODEL_SOURCES.runtime.folder)
  const entry = path.join(runtimeDir, OMR_MODEL_SOURCES.runtime.files[0].name)
  if (!fs.existsSync(entry)) {
    throw new Error(`${entry} is missing: run npm run omr:fetch-models`)
  }
  const ort = await import(pathToFileURL(entry).href)
  ort.env.wasm.wasmPaths = `${runtimeDir}${path.sep}`
  ort.env.wasm.numThreads = 1
  return ort
}
