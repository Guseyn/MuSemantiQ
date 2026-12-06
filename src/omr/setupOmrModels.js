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
 *   - `pdfjs`: false to not load pdf.js in a browser;
 *   - `text`: false not to load tesseract, the OCR that reads printed words
 *     (titles, instrument titles, tempo marks, lyrics). It is loaded when its
 *     files were fetched, and skipped, with no error, when they were not.
 *     Tesseract is WebAssembly, so with `runtime: 'purejs'` it is not loaded
 *     unless `text` is true;
 *   - `runtime`: `'onnxruntime'` (default), or `'purejs'` for the runtime
 *     written in plain JavaScript (src/omr/purejs), which needs no
 *     WebAssembly and no `onnxruntime-web/` folder, and is about 20 times
 *     slower (a page takes minutes). Its results agree with onnxruntime's to
 *     about 1e-5, not byte for byte, so a reading can differ in a detection or
 *     two (scripts/omr-compare-inference.js).
 *
 * Returns `{ models, meta, size, runtime, textReader, pdfjs }`, `textReader`
 * and `pdfjs` being null when not loaded.
 */

import OMR_MODEL_SOURCES from '#msq/omr/omrModelSources.js'
import onnxRuntimeFiles from '#msq/omr/detector/onnxRuntimeFiles.js'
import openOmrModels from '#msq/omr/detector/openOmrModels.js'
import openTextReader from '#msq/omr/text/openTextReader.js'
import fetchTextReaderFiles from '#msq/omr/text/fetchTextReaderFiles.js'

export default async function setupOmrModels (modelConfig = {}) {
  const { size = '2m', numThreads = null, runtime = 'onnxruntime' } = modelConfig
  if (runtime !== 'onnxruntime' && runtime !== 'purejs') {
    throw new Error(`setupOmrModels: runtime is 'onnxruntime' or 'purejs', not '${runtime}'`)
  }
  const withText = modelConfig.text ?? runtime !== 'purejs'
  const isNode = typeof globalThis.process !== 'undefined' && Boolean(globalThis.process.versions?.node)
  if (isNode && !modelConfig.modelUrl) {
    const { default: openOmrModelsFromDisk } = await import('#msq/omr/node/openOmrModelsFromDisk.js')
    const modelDir = modelConfig.modelDir ?? 'src/omr/model'
    const opened = await openOmrModelsFromDisk({ modelDir, size, numThreads, runtime })
    let textReader = null
    if (withText) {
      const { default: openTextReaderFromDisk } = await import('#msq/omr/node/openTextReaderFromDisk.js')
      textReader = await openTextReaderFromDisk({ modelDir })
    }
    return { ...opened, size, runtime, textReader, pdfjs: null }
  }
  if (!modelConfig.modelUrl) {
    throw new Error('setupOmrModels needs modelConfig.modelUrl in a browser: the URL src/omr/model is served at')
  }
  const base = new URL(modelConfig.modelUrl.endsWith('/') ? modelConfig.modelUrl : `${modelConfig.modelUrl}/`, globalThis.location?.href)
  let ort
  if (runtime === 'purejs') {
    const { default: createPureJsRuntime } = await import('#msq/omr/purejs/createPureJsRuntime.js')
    ort = createPureJsRuntime()
  } else {
    const { module, wasmPaths } = onnxRuntimeFiles(new URL(`${OMR_MODEL_SOURCES.runtime.folder}/`, base).href)
    ort = await import(module)
    ort.env.wasm.wasmPaths = wasmPaths
    if (numThreads) {
      ort.env.wasm.numThreads = numThreads
    }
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
  let textReader = null
  if (withText) {
    const files = await fetchTextReaderFiles(base.href)
    textReader = files ? await openTextReader(files) : null
  }
  let pdfjs = null
  if (modelConfig.pdfjs !== false) {
    const [ pdfModule, pdfWorker ] = OMR_MODEL_SOURCES.pdfjs.files.map(({ name }) => new URL(`${OMR_MODEL_SOURCES.pdfjs.folder}/${name}`, base).href)
    pdfjs = await import(pdfModule)
    pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker
  }
  return { ...opened, size, runtime, textReader, pdfjs }
}
