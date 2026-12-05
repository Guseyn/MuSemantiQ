'use strict'

/**
 * ONNX MatMul, as numpy's matmul: the last two axes multiply as matrices,
 * the axes before them broadcast; a 1-D input is a row (first) or a column
 * (second) that the result leaves out again.
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import broadcastDims from '#msq/omr/purejs/tensor/broadcastDims.js'
import broadcastStrides from '#msq/omr/purejs/tensor/broadcastStrides.js'

export default function matMul ([ a, b ]) {
  const aDims = a.dims.length === 1 ? [ 1, a.dims[0] ] : a.dims
  const bDims = b.dims.length === 1 ? [ b.dims[0], 1 ] : b.dims
  const rows = aDims[aDims.length - 2]
  const inner = aDims[aDims.length - 1]
  const columns = bDims[bDims.length - 1]
  if (bDims[bDims.length - 2] !== inner) {
    throw new Error(`pure-JS runtime: MatMul of [${a.dims}] and [${b.dims}]`)
  }
  const batchDims = broadcastDims(aDims.slice(0, -2), bDims.slice(0, -2))
  const batches = batchDims.reduce((product, dim) => product * dim, 1)
  const aBatchStrides = broadcastStrides(aDims.slice(0, -2), batchDims)
  const bBatchStrides = broadcastStrides(bDims.slice(0, -2), batchDims)
  const out = new Float32Array(batches * rows * columns)
  const x = a.data
  const y = b.data
  const row = new Float64Array(columns)
  const counters = new Array(batchDims.length).fill(0)
  for (let batch = 0; batch < batches; batch++) {
    let aBase = 0
    let bBase = 0
    for (let axis = 0; axis < batchDims.length; axis++) {
      aBase += counters[axis] * aBatchStrides[axis]
      bBase += counters[axis] * bBatchStrides[axis]
    }
    aBase *= rows * inner
    bBase *= inner * columns
    for (let i = 0; i < rows; i++) {
      row.fill(0)
      for (let k = 0; k < inner; k++) {
        const value = x[aBase + i * inner + k]
        if (value === 0) continue
        const bRow = bBase + k * columns
        for (let j = 0; j < columns; j++) row[j] += value * y[bRow + j]
      }
      out.set(row, (batch * rows + i) * columns)
    }
    for (let axis = batchDims.length - 1; axis >= 0; axis--) {
      if (++counters[axis] < batchDims[axis]) break
      counters[axis] = 0
    }
  }
  const dims = [ ...batchDims ]
  if (a.dims.length > 1) dims.push(rows)
  if (b.dims.length > 1) dims.push(columns)
  return [ new Tensor('float32', out, dims) ]
}
