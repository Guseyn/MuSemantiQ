'use strict'

/**
 * The pure-JS runtime, shaped like the part of onnxruntime the recognizer
 * uses: `{ Tensor, InferenceSession: { create (bytes) } }`, a session's
 * `run (feeds)` resolving to its outputs. It reads the same `.onnx` files and
 * runs them in plain JavaScript, with no WebAssembly, so `openOmrModels` takes
 * it in place of onnxruntime with nothing else changed.
 *
 * It runs the ops the recognition networks use (operators.js), one thread,
 * float32 values computed in double precision and rounded on store.
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import fromOrtLike from '#msq/omr/purejs/tensor/fromOrtLike.js'
import toOrtLike from '#msq/omr/purejs/tensor/toOrtLike.js'
import readOnnxModel from '#msq/omr/purejs/onnx/readOnnxModel.js'
import runOnnxGraph from '#msq/omr/purejs/runOnnxGraph.js'
import OPERATORS from '#msq/omr/purejs/operators.js'

export default function createPureJsRuntime () {
  return {
    Tensor,
    InferenceSession: {
      async create (bytes) {
        const graph = readOnnxModel(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes))
        return {
          inputNames: graph.inputs,
          outputNames: graph.outputs,
          async run (feeds) {
            const inputs = {}
            for (const name of graph.inputs) {
              if (!feeds[name]) throw new Error(`pure-JS runtime: the input ${name} was not given`)
              inputs[name] = fromOrtLike(feeds[name])
            }
            const outputs = runOnnxGraph(graph, inputs, OPERATORS)
            const result = {}
            for (const [ name, tensor ] of Object.entries(outputs)) result[name] = toOrtLike(tensor)
            return result
          }
        }
      }
    }
  }
}
