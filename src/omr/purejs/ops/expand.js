'use strict'

/**
 * ONNX Expand: the input broadcast to `shape` (both ways, as numpy would).
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import createTypedArray from '#msq/omr/purejs/tensor/createTypedArray.js'
import broadcastDims from '#msq/omr/purejs/tensor/broadcastDims.js'
import broadcastStrides from '#msq/omr/purejs/tensor/broadcastStrides.js'
import toNumbers from '#msq/omr/purejs/tensor/toNumbers.js'

export default function expand ([ x, shape ]) {
  const dims = broadcastDims(x.dims, toNumbers(shape))
  const size = dims.reduce((product, dim) => product * dim, 1)
  const strides = broadcastStrides(x.dims, dims)
  const out = createTypedArray(x.type, size)
  const counters = new Array(dims.length).fill(0)
  let from = 0
  for (let i = 0; i < size; i++) {
    out[i] = x.data[from]
    for (let axis = dims.length - 1; axis >= 0; axis--) {
      from += strides[axis]
      if (++counters[axis] < dims[axis]) break
      from -= strides[axis] * dims[axis]
      counters[axis] = 0
    }
  }
  return [ new Tensor(x.type, out, dims) ]
}
