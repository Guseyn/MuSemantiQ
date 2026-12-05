'use strict'

/**
 * ONNX Gather: the slices of `data` along `axis` at `indices` (negative
 * counts from the end); the indices' shape takes the place of that axis.
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import createTypedArray from '#msq/omr/purejs/tensor/createTypedArray.js'
import normalizeAxis from '#msq/omr/purejs/tensor/normalizeAxis.js'

export default function gather ([ data, indices ], { axis = 0 }) {
  const at = normalizeAxis(axis, data.dims.length)
  const outer = data.dims.slice(0, at).reduce((product, dim) => product * dim, 1)
  const inner = data.dims.slice(at + 1).reduce((product, dim) => product * dim, 1)
  const length = data.dims[at]
  const dims = [ ...data.dims.slice(0, at), ...indices.dims, ...data.dims.slice(at + 1) ]
  const out = createTypedArray(data.type, outer * indices.size * inner)
  let offset = 0
  for (let o = 0; o < outer; o++) {
    for (let i = 0; i < indices.size; i++) {
      let index = Number(indices.data[i])
      if (index < 0) index += length
      const from = (o * length + index) * inner
      out.set(data.data.subarray(from, from + inner), offset)
      offset += inner
    }
  }
  return [ new Tensor(data.type, out, dims) ]
}
