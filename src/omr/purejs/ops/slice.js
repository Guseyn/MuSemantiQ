'use strict'

/**
 * ONNX Slice: along each of `axes`, the elements from `starts` to `ends` by
 * `steps`, clamped to the axis as ONNX says (negative counts from the end).
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import createTypedArray from '#msq/omr/purejs/tensor/createTypedArray.js'
import toNumbers from '#msq/omr/purejs/tensor/toNumbers.js'
import normalizeAxis from '#msq/omr/purejs/tensor/normalizeAxis.js'
import stridesOf from '#msq/omr/purejs/tensor/stridesOf.js'

export default function slice ([ x, startsTensor, endsTensor, axesTensor, stepsTensor ]) {
  const rank = x.dims.length
  const starts = toNumbers(startsTensor)
  const ends = toNumbers(endsTensor)
  const axes = axesTensor ? toNumbers(axesTensor).map((axis) => normalizeAxis(axis, rank)) : starts.map((_, axis) => axis)
  const steps = stepsTensor ? toNumbers(stepsTensor) : starts.map(() => 1)
  const begin = new Array(rank).fill(0)
  const step = new Array(rank).fill(1)
  const dims = [ ...x.dims ]
  axes.forEach((axis, i) => {
    const length = x.dims[axis]
    const s = steps[i]
    let start = starts[i] < 0 ? starts[i] + length : starts[i]
    let end = ends[i] < 0 ? ends[i] + length : ends[i]
    if (s > 0) {
      start = Math.min(Math.max(start, 0), length)
      end = Math.min(Math.max(end, 0), length)
      dims[axis] = Math.max(0, Math.ceil((end - start) / s))
    } else {
      start = Math.min(Math.max(start, -1), length - 1)
      end = Math.min(Math.max(end, -1), length - 1)
      dims[axis] = Math.max(0, Math.ceil((end - start) / s))
    }
    begin[axis] = start
    step[axis] = s
  })
  const size = dims.reduce((product, dim) => product * dim, 1)
  const out = createTypedArray(x.type, size)
  const strides = stridesOf(x.dims)
  const counters = new Array(rank).fill(0)
  for (let i = 0; i < size; i++) {
    let from = 0
    for (let axis = 0; axis < rank; axis++) from += (begin[axis] + counters[axis] * step[axis]) * strides[axis]
    out[i] = x.data[from]
    for (let axis = rank - 1; axis >= 0; axis--) {
      if (++counters[axis] < dims[axis]) break
      counters[axis] = 0
    }
  }
  return [ new Tensor(x.type, out, dims) ]
}
