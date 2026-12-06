'use strict'

/**
 * ONNX ConstantOfShape: a tensor of `shape` filled with `value` (a float 0 by
 * default).
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import createTypedArray from '#msq/omr/purejs/tensor/createTypedArray.js'
import toNumbers from '#msq/omr/purejs/tensor/toNumbers.js'

export default function constantOfShape ([ shape ], { value }) {
  const dims = toNumbers(shape)
  const type = value ? value.type : 'float32'
  const out = createTypedArray(type, dims.reduce((product, dim) => product * dim, 1))
  out.fill(value ? value.data[0] : 0)
  return [ new Tensor(type, out, dims) ]
}
