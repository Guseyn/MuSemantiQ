'use strict'

/**
 * ONNX ScatterElements: a copy of `data` where each element of `updates` is
 * written (or with `reduction: 'add'`, added) at its own position, the index
 * along `axis` replaced by the one in `indices`.
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import normalizeAxis from '#msq/omr/purejs/tensor/normalizeAxis.js'
import stridesOf from '#msq/omr/purejs/tensor/stridesOf.js'

export default function scatterElements ([ data, indices, updates ], { axis = 0, reduction = 'none' }) {
  if (reduction !== 'none' && reduction !== 'add') {
    throw new Error(`pure-JS runtime: ScatterElements with reduction ${reduction} is not supported`)
  }
  const rank = data.dims.length
  const at = normalizeAxis(axis, rank)
  const strides = stridesOf(data.dims)
  const out = data.data.slice()
  const counters = new Array(rank).fill(0)
  for (let i = 0; i < indices.size; i++) {
    let index = Number(indices.data[i])
    if (index < 0) index += data.dims[at]
    let to = 0
    for (let a = 0; a < rank; a++) to += (a === at ? index : counters[a]) * strides[a]
    out[to] = reduction === 'add' ? out[to] + updates.data[i] : updates.data[i]
    for (let a = rank - 1; a >= 0; a--) {
      if (++counters[a] < indices.dims[a]) break
      counters[a] = 0
    }
  }
  return [ new Tensor(data.type, out, data.dims) ]
}
