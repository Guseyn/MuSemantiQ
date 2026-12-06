'use strict'

/**
 * An element-wise op of one input (Sigmoid, Exp, Not…), made for one
 * `apply (x)`, the result of the type `typeOf` gives.
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import createTypedArray from '#msq/omr/purejs/tensor/createTypedArray.js'

export default function createUnaryOp (apply, typeOf = (type) => type) {
  return function unaryOp ([ x ]) {
    const out = createTypedArray(typeOf(x.type), x.size)
    const data = x.data
    for (let i = 0; i < x.size; i++) out[i] = apply(data[i])
    return [ new Tensor(typeOf(x.type), out, x.dims) ]
  }
}
