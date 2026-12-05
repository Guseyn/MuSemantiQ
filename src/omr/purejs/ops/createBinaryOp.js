'use strict'

/**
 * An element-wise op of two inputs with broadcasting (Add, Mul, Equal…),
 * made for one `apply (a, b)`. The result has the type `typeOf` gives from the
 * first input's type. Each op gets its own copy of the loops, so the engine
 * can compile `apply` into them.
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import createTypedArray from '#msq/omr/purejs/tensor/createTypedArray.js'
import broadcastDims from '#msq/omr/purejs/tensor/broadcastDims.js'
import broadcastStrides from '#msq/omr/purejs/tensor/broadcastStrides.js'

export default function createBinaryOp (apply, typeOf = (type) => type) {
  return function binaryOp ([ a, b ]) {
    const dims = broadcastDims(a.dims, b.dims)
    const size = dims.reduce((product, dim) => product * dim, 1)
    const out = createTypedArray(typeOf(a.type), size)
    const x = a.data
    const y = b.data
    if (a.size === size && b.size === size) {
      for (let i = 0; i < size; i++) out[i] = apply(x[i], y[i])
    } else if (b.size === 1) {
      const value = y[0]
      for (let i = 0; i < size; i++) out[i] = apply(x[i], value)
    } else if (a.size === 1) {
      const value = x[0]
      for (let i = 0; i < size; i++) out[i] = apply(value, y[i])
    } else if (size > 0) {
      const rank = dims.length
      const aStrides = broadcastStrides(a.dims, dims)
      const bStrides = broadcastStrides(b.dims, dims)
      const inner = dims[rank - 1]
      const aInner = aStrides[rank - 1]
      const bInner = bStrides[rank - 1]
      const counters = new Array(rank).fill(0)
      let aBase = 0
      let bBase = 0
      for (let at = 0; at < size; at += inner) {
        let ai = aBase
        let bi = bBase
        for (let i = 0; i < inner; i++) {
          out[at + i] = apply(x[ai], y[bi])
          ai += aInner
          bi += bInner
        }
        for (let axis = rank - 2; axis >= 0; axis--) {
          counters[axis]++
          aBase += aStrides[axis]
          bBase += bStrides[axis]
          if (counters[axis] < dims[axis]) break
          aBase -= aStrides[axis] * dims[axis]
          bBase -= bStrides[axis] * dims[axis]
          counters[axis] = 0
        }
      }
    }
    return [ new Tensor(typeOf(a.type), out, dims) ]
  }
}
