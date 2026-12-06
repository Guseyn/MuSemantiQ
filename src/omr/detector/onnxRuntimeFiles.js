'use strict'

/**
 * Where the files of onnxruntime-web are, given the folder (a URL, or in Node
 * a path) they were fetched into by `npm run omr:fetch-models`:
 *
 *   - `module`: what to import, the runtime itself;
 *   - `wasmPaths`: what to set `ort.env.wasm.wasmPaths` to, so the runtime
 *     finds its loader and `.wasm` under the names they were saved as
 *     (`src/omr/omrModelSources.js` says why they are renamed).
 */

import OMR_MODEL_SOURCES from '#msq/omr/omrModelSources.js'

export default function onnxRuntimeFiles (folder) {
  const base = folder.endsWith('/') ? folder : `${folder}/`
  const [ module, loader, wasm ] = OMR_MODEL_SOURCES.runtime.files.map(({ name }) => `${base}${name}`)
  return { module, wasmPaths: { mjs: loader, wasm } }
}
