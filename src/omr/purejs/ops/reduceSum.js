'use strict'

/**
 * ONNX ReduceSum (opset 13): the sum along `axes` (an input), kept as axes of
 * size 1 with `keepdims`. With no axes it sums everything, unless
 * `noop_with_empty_axes`.
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import createTypedArray from '#msq/omr/purejs/tensor/createTypedArray.js'
import normalizeAxis from '#msq/omr/purejs/tensor/normalizeAxis.js'
import stridesOf from '#msq/omr/purejs/tensor/stridesOf.js'
import toNumbers from '#msq/omr/purejs/tensor/toNumbers.js'

export default function reduceSum ([ x, axesTensor ], { keepdims = 1, noop_with_empty_axes: noop = 0 }) {
  const rank = x.dims.length
  const given = axesTensor && axesTensor.size > 0 ? toNumbers(axesTensor).map((axis) => normalizeAxis(axis, rank)) : []
  if (given.length === 0 && noop) return [ x ]
  const axes = new Set(given.length > 0 ? given : x.dims.map((_, axis) => axis))
  const keptDims = x.dims.map((dim, axis) => axes.has(axis) ? 1 : dim)
  const keptStrides = stridesOf(keptDims)
  const out = createTypedArray(x.type, keptDims.reduce((product, dim) => product * dim, 1))
  const counters = new Array(rank).fill(0)
  for (let i = 0; i < x.size; i++) {
    let to = 0
    for (let axis = 0; axis < rank; axis++) if (!axes.has(axis)) to += counters[axis] * keptStrides[axis]
    out[to] += x.data[i]
    for (let axis = rank - 1; axis >= 0; axis--) {
      if (++counters[axis] < x.dims[axis]) break
      counters[axis] = 0
    }
  }
  const dims = keepdims ? keptDims : x.dims.filter((_, axis) => !axes.has(axis))
  return [ new Tensor(x.type, out, dims) ]
}
