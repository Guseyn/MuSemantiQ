'use strict'

/**
 * Node only: tesseract (`openTextReader`), from `src/omr/model/tesseract/` (or
 * `modelDir`), or null when its files were not fetched.
 */

import fsp from 'node:fs/promises'
import path from 'node:path'
import zlib from 'node:zlib'
import { createRequire } from 'node:module'

import OMR_MODEL_SOURCES from '#msq/omr/omrModelSources.js'
import openTextReader from '#msq/omr/text/openTextReader.js'

export default async function openTextReaderFromDisk ({ modelDir = 'src/omr/model' } = {}) {
  const folder = path.join(modelDir, OMR_MODEL_SOURCES.tesseract.folder)
  const [ script, wasm, model ] = OMR_MODEL_SOURCES.tesseract.files.map(({ name }) => path.join(folder, name))
  try {
    const [ coreScript, wasmBytes, zipped ] = await Promise.all([ fsp.readFile(script, 'utf8'), fsp.readFile(wasm), fsp.readFile(model) ])
    return openTextReader({
      coreScript,
      wasm: new Uint8Array(wasmBytes),
      traineddata: new Uint8Array(zlib.gunzipSync(zipped)),
      require: createRequire(import.meta.url)
    })
  } catch (error) {
    if (error.code === 'ENOENT') {
      return null
    }
    throw error
  }
}
