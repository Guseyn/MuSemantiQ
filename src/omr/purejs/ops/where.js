'use strict'

/**
 * ONNX Where: x where the condition holds, y where it doesn't, broadcast.
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import createTypedArray from '#msq/omr/purejs/tensor/createTypedArray.js'
import broadcastDims from '#msq/omr/purejs/tensor/broadcastDims.js'
import broadcastStrides from '#msq/omr/purejs/tensor/broadcastStrides.js'

export default function where ([ condition, x, y ]) {
  const dims = broadcastDims(condition.dims, x.dims, y.dims)
  const size = dims.reduce((product, dim) => product * dim, 1)
  const strides = [ condition, x, y ].map((tensor) => broadcastStrides(tensor.dims, dims))
  const out = createTypedArray(x.type, size)
  const counters = new Array(dims.length).fill(0)
  const at = [ 0, 0, 0 ]
  for (let i = 0; i < size; i++) {
    out[i] = condition.data[at[0]] ? x.data[at[1]] : y.data[at[2]]
    for (let axis = dims.length - 1; axis >= 0; axis--) {
      for (let t = 0; t < 3; t++) at[t] += strides[t][axis]
      if (++counters[axis] < dims[axis]) break
      for (let t = 0; t < 3; t++) at[t] -= strides[t][axis] * dims[axis]
      counters[axis] = 0
    }
  }
  return [ new Tensor(x.type, out, dims) ]
}
