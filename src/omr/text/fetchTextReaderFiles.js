'use strict'

/**
 * Browser: tesseract's three files from where `src/omr/model/tesseract/` is
 * served (`base`, a URL ending in /), as `openTextReader` takes them, the
 * English model unzipped with `DecompressionStream`, unless the server already
 * unzipped it (sending it with `Content-Encoding: gzip`), which its first two
 * bytes tell. Null when the first is not there (the files were not fetched).
 */

import OMR_MODEL_SOURCES from '#msq/omr/omrModelSources.js'

export default async function fetchTextReaderFiles (base) {
  const [ script, wasm, model ] = OMR_MODEL_SOURCES.tesseract.files.map(({ name }) => new URL(`${OMR_MODEL_SOURCES.tesseract.folder}/${name}`, base))
  const scriptResponse = await fetch(script)
  if (!scriptResponse.ok) {
    return null
  }
  const [ wasmResponse, modelResponse ] = await Promise.all([ fetch(wasm), fetch(model) ])
  if (!wasmResponse.ok || !modelResponse.ok) {
    throw new Error(`${wasm} or ${model} could not be fetched: were the models fetched (npm run omr:fetch-models)?`)
  }
  let traineddata = new Uint8Array(await modelResponse.arrayBuffer())
  if (traineddata[0] === 0x1f && traineddata[1] === 0x8b) {
    const unzipped = new Blob([ traineddata ]).stream().pipeThrough(new DecompressionStream('gzip'))
    traineddata = new Uint8Array(await new Response(unzipped).arrayBuffer())
  }
  return {
    coreScript: await scriptResponse.text(),
    wasm: new Uint8Array(await wasmResponse.arrayBuffer()),
    traineddata
  }
}
