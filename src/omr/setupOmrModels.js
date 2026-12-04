'use strict'

/**
 * Loads what recognition needs, once: the networks of one detector size and
 * the evidence model, the runtime that runs them, and (in a browser) pdf.js.
 * The result, `omrModels`, is passed to `translateImageToMsq` and
 * `translateImagesToMsqPages`, as `setupFonts`'s result is passed to the
 * drawing functions.
 *
 * Everything comes from the folder `npm run omr:fetch-models` fills,
 * `src/omr/model/`, with `onnx/`, `onnxruntime-web/` and `pdfjs/` in it:
 *
 *   - **Node.js**: `modelConfig.modelDir`, a path, `src/omr/model` by default
 *     (relative to the working directory). PDF is not read in Node.js: there is
 *     no canvas to draw pages on; give the pages as images.
 *   - **Browser**: `modelConfig.modelUrl`, required, the URL that folder is
 *     served at (the apps of this repository serve it at `/omr-model/`).
 *     Relative URLs are taken from the page or worker that calls this.
 *
 * Other settings:
 *
 *   - `size`: the detector, `'2m'` (default) or `'28m'` (when it was fetched);
 *   - `numThreads`: the runtime's threads. One in Node.js, which makes results
 *     repeatable; in a browser the runtime's default, which uses more only when
 *     the page is cross-origin isolated;
 *   - `pdfjs`: false to not load pdf.js in a browser.
 *
 * Returns `{ models, meta, size, pdfjs }`, `pdfjs` being the module or null.
 */

import OMR_MODEL_SOURCES from '#msq/omr/omrModelSources.js'
import onnxRuntimeFiles from '#msq/omr/detector/onnxRuntimeFiles.js'
import openOmrModels from '#msq/omr/detector/openOmrModels.js'

export default async function setupOmrModels (modelConfig = {}) {
  const { size = '2m', numThreads = null } = modelConfig
  const isNode = typeof globalThis.process !== 'undefined' && Boolean(globalThis.process.versions?.node)
  if (isNode && !modelConfig.modelUrl) {
    const { default: openOmrModelsFromDisk } = await import('#msq/omr/node/openOmrModelsFromDisk.js')
    const opened = await openOmrModelsFromDisk({ modelDir: modelConfig.modelDir ?? 'src/omr/model', size, numThreads })
    return { ...opened, size, pdfjs: null }
  }
  if (!modelConfig.modelUrl) {
    throw new Error('setupOmrModels needs modelConfig.modelUrl in a browser: the URL src/omr/model is served at')
  }
  const base = new URL(modelConfig.modelUrl.endsWith('/') ? modelConfig.modelUrl : `${modelConfig.modelUrl}/`, globalThis.location?.href)
  const { module, wasmPaths } = onnxRuntimeFiles(new URL(`${OMR_MODEL_SOURCES.runtime.folder}/`, base).href)
  const ort = await import(module)
  ort.env.wasm.wasmPaths = wasmPaths
  if (numThreads) {
    ort.env.wasm.numThreads = numThreads
  }
  const readModelFile = async (name) => {
    const url = new URL(`onnx/${name}`, base)
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error(`${url} answered ${response.status}: is src/omr/model served there, and were the models fetched?`)
    }
    return new Uint8Array(await response.arrayBuffer())
  }
  const opened = await openOmrModels({ ort, readModelFile, size })
  let pdfjs = null
  if (modelConfig.pdfjs !== false) {
    const [ pdfModule, pdfWorker ] = OMR_MODEL_SOURCES.pdfjs.files.map(({ name }) => new URL(`${OMR_MODEL_SOURCES.pdfjs.folder}/${name}`, base).href)
    pdfjs = await import(pdfModule)
    pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker
  }
  return { ...opened, size, pdfjs }
}
