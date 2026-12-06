'use strict'

/**
 * ONNX Softmax (opset 13): e^x over the sum of e^x along `axis`, the largest
 * value taken off first so nothing overflows.
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import normalizeAxis from '#msq/omr/purejs/tensor/normalizeAxis.js'

export default function softmax ([ x ], { axis = -1 }) {
  const at = normalizeAxis(axis, x.dims.length)
  const length = x.dims[at]
  const inner = x.dims.slice(at + 1).reduce((product, dim) => product * dim, 1)
  const outer = x.size / (length * inner)
  const out = new Float32Array(x.size)
  for (let o = 0; o < outer; o++) {
    for (let i = 0; i < inner; i++) {
      const base = o * length * inner + i
      let largest = -Infinity
      for (let k = 0; k < length; k++) largest = Math.max(largest, x.data[base + k * inner])
      let sum = 0
      for (let k = 0; k < length; k++) sum += Math.exp(x.data[base + k * inner] - largest)
      for (let k = 0; k < length; k++) out[base + k * inner] = Math.exp(x.data[base + k * inner] - largest) / sum
    }
  }
  return [ new Tensor('float32', out, x.dims) ]
}
