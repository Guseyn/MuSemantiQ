'use strict'

/**
 * ONNX LayerNormalization: over the axes from `axis` on, each group of values
 * less its mean, over its standard deviation (with `epsilon`), times `scale`
 * plus `bias`. Only the normalized output is made (the mean and inverse
 * standard deviation outputs are not used by the networks).
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import normalizeAxis from '#msq/omr/purejs/tensor/normalizeAxis.js'

export default function layerNormalization ([ x, scale, bias ], { axis = -1, epsilon = 1e-5 }) {
  const at = normalizeAxis(axis, x.dims.length)
  const length = x.dims.slice(at).reduce((product, dim) => product * dim, 1)
  const groups = x.size / length
  const out = new Float32Array(x.size)
  for (let g = 0; g < groups; g++) {
    const base = g * length
    let mean = 0
    for (let k = 0; k < length; k++) mean += x.data[base + k]
    mean /= length
    let variance = 0
    for (let k = 0; k < length; k++) variance += (x.data[base + k] - mean) ** 2
    const inverse = 1 / Math.sqrt(variance / length + epsilon)
    for (let k = 0; k < length; k++) {
      out[base + k] = (x.data[base + k] - mean) * inverse * scale.data[k % scale.size] + (bias ? bias.data[k % bias.size] : 0)
    }
  }
  return [ new Tensor('float32', out, x.dims) ]
}
