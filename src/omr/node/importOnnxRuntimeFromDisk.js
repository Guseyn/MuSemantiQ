'use strict'

/**
 * Node only: onnxruntime-web, as `npm run omr:fetch-models` puts it in
 * `src/omr/model/onnxruntime-web/`, ready to open sessions.
 *
 * The same runtime runs in the browser and here, so the tests run the networks
 * as a page will. It runs on one thread: the result then never depends on how
 * work is split between threads, and it is the same on every run, which the
 * tests compare byte for byte. `numThreads` changes that.
 *
 * `modelDir` is `src/omr/model` unless given. Throws, saying what to run, when
 * the runtime has not been fetched.
 */

import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

import OMR_MODEL_SOURCES from '#msq/omr/omrModelSources.js'
import onnxRuntimeFiles from '#msq/omr/detector/onnxRuntimeFiles.js'

export default async function importOnnxRuntimeFromDisk ({ modelDir = 'src/omr/model', numThreads = null } = {}) {
  const { module, wasmPaths } = onnxRuntimeFiles(pathToFileURL(path.resolve(modelDir, OMR_MODEL_SOURCES.runtime.folder)).href)
  if (!fs.existsSync(new URL(module))) {
    throw new Error(`${new URL(module).pathname} is missing: run npm run omr:fetch-models`)
  }
  const ort = await import(module)
  ort.env.wasm.wasmPaths = wasmPaths
  ort.env.wasm.numThreads = numThreads ?? 1
  return ort
}
