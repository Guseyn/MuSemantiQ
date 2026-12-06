'use strict'

/**
 * ONNX Transpose: the axes in the order `perm` gives (reversed by default).
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import createTypedArray from '#msq/omr/purejs/tensor/createTypedArray.js'
import stridesOf from '#msq/omr/purejs/tensor/stridesOf.js'

export default function transpose ([ x ], { perm }) {
  const rank = x.dims.length
  const order = perm || x.dims.map((_, axis) => rank - 1 - axis)
  const dims = order.map((axis) => x.dims[axis])
  const inStrides = stridesOf(x.dims)
  const strides = order.map((axis) => inStrides[axis])
  const out = createTypedArray(x.type, x.size)
  const counters = new Array(rank).fill(0)
  let from = 0
  for (let i = 0; i < x.size; i++) {
    out[i] = x.data[from]
    for (let axis = rank - 1; axis >= 0; axis--) {
      from += strides[axis]
      if (++counters[axis] < dims[axis]) break
      from -= strides[axis] * dims[axis]
      counters[axis] = 0
    }
  }
  return [ new Tensor(x.type, out, dims) ]
}
