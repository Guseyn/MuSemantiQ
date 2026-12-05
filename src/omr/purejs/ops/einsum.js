'use strict'

/**
 * ONNX Einsum, for the one equation the evidence model uses,
 * `hk,bkij->bhij`: for every b, i and j, the h×k matrix times the k values
 * along the second axis. Other equations stop the run with the equation.
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'

export default function einsum ([ a, b ], { equation }) {
  if (equation.replace(/\s/g, '') !== 'hk,bkij->bhij') {
    throw new Error(`pure-JS runtime: Einsum ${equation} is not supported`)
  }
  const [ heads, inner ] = a.dims
  const [ batches, , rows, columns ] = b.dims
  const plane = rows * columns
  const out = new Float32Array(batches * heads * plane)
  const sums = new Float64Array(plane)
  for (let n = 0; n < batches; n++) {
    for (let h = 0; h < heads; h++) {
      sums.fill(0)
      for (let k = 0; k < inner; k++) {
        const weight = a.data[h * inner + k]
        const from = (n * inner + k) * plane
        for (let p = 0; p < plane; p++) sums[p] += weight * b.data[from + p]
      }
      out.set(sums, (n * heads + h) * plane)
    }
  }
  return [ new Tensor('float32', out, [ batches, heads, rows, columns ]) ]
}
