'use strict'

/**
 * ONNX GatherElements: an output the shape of `indices`, each element taken
 * from `data` at its own position but with the index along `axis` replaced
 * by the one in `indices`.
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import createTypedArray from '#msq/omr/purejs/tensor/createTypedArray.js'
import normalizeAxis from '#msq/omr/purejs/tensor/normalizeAxis.js'
import stridesOf from '#msq/omr/purejs/tensor/stridesOf.js'

export default function gatherElements ([ data, indices ], { axis = 0 }) {
  const rank = data.dims.length
  const at = normalizeAxis(axis, rank)
  const strides = stridesOf(data.dims)
  const out = createTypedArray(data.type, indices.size)
  const counters = new Array(rank).fill(0)
  for (let i = 0; i < indices.size; i++) {
    let index = Number(indices.data[i])
    if (index < 0) index += data.dims[at]
    let from = 0
    for (let a = 0; a < rank; a++) from += (a === at ? index : counters[a]) * strides[a]
    out[i] = data.data[from]
    for (let a = rank - 1; a >= 0; a--) {
      if (++counters[a] < indices.dims[a]) break
      counters[a] = 0
    }
  }
  return [ new Tensor(data.type, out, indices.dims) ]
}
