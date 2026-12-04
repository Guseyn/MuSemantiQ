'use strict'

/**
 * Node only: the recognition models of one detector size, opened from
 * `src/omr/model/` (or `modelDir`) with the onnxruntime-web fetched beside
 * them, on one thread unless `numThreads` says otherwise. See `openOmrModels`
 * for what it returns.
 */

import fsp from 'node:fs/promises'
import path from 'node:path'

import importOnnxRuntimeFromDisk from '#msq/omr/node/importOnnxRuntimeFromDisk.js'
import openOmrModels from '#msq/omr/detector/openOmrModels.js'

export default async function openOmrModelsFromDisk ({ modelDir = 'src/omr/model', size = '2m', numThreads = null } = {}) {
  const ort = await importOnnxRuntimeFromDisk({ modelDir, numThreads })
  const readModelFile = async (name) => new Uint8Array(await fsp.readFile(path.join(modelDir, 'onnx', name)))
  return openOmrModels({ ort, readModelFile, size })
}
