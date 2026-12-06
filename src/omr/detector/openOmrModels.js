'use strict'

/**
 * Opens the networks of one detector size, and the evidence model, with any
 * ONNX Runtime that has the common API: onnxruntime-web in the browser and in
 * Node (as the tests use it), or onnxruntime-node.
 *
 * Nothing here reads files or fetches: `readModelFile(name)` gives the bytes of
 * a file of `src/omr/model/onnx/` (a `Uint8Array`), so the same function serves
 * Node (from disk) and the browser (from a URL). The model files are named by
 * `modelFiles`; `copista-meta.json` comes with them.
 *
 * Returns `{ models, meta }`:
 *
 *   - `models`: `{ trunk, verifier, evidence }`, async functions over plain
 *     `{ data, dims }` tensors (`createModels`);
 *   - `meta`: `copista-meta.json`, with `detector` (the chosen size's settings)
 *     and `size` added, as MusicOCR's own loader gives it.
 */

import META_FILE from '#msq/omr/detector/constants/metaFile.js'
import createModels from '#msq/omr/detector/createModels.js'
import modelFiles from '#msq/omr/detector/modelFiles.js'

export default async function openOmrModels ({ ort, readModelFile, size = '2m', sessionOptions = {} }) {
  const metaFile = JSON.parse(new TextDecoder().decode(await readModelFile(META_FILE)))
  if (!metaFile.detectors[size]) {
    throw new Error(`copista-meta.json has no detector of size "${size}"`)
  }
  const meta = { ...metaFile, detector: metaFile.detectors[size], size }
  const sessions = {}
  for (const [ role, name ] of Object.entries(modelFiles(size))) {
    sessions[role] = await ort.InferenceSession.create(await readModelFile(name), sessionOptions)
  }
  return { models: createModels(ort, sessions, meta), meta }
}
