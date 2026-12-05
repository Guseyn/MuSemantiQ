'use strict'

/**
 * ONNX Cast: the values in another type. Floats cast to an integer type drop
 * their fraction; anything cast to bool is 1 unless it is 0.
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import createTypedArray from '#msq/omr/purejs/tensor/createTypedArray.js'
import ONNX_DATA_TYPES from '#msq/omr/purejs/onnx/onnxDataTypes.js'

const INTEGER_TYPES = new Set([ 'int64', 'int32', 'int16', 'int8', 'uint8' ])

export default function cast ([ x ], { to }) {
  const type = ONNX_DATA_TYPES[to]
  if (!type) {
    throw new Error(`pure-JS runtime: Cast to data type ${to} is not supported`)
  }
  const out = createTypedArray(type, x.size)
  const data = x.data
  if (type === 'bool') {
    for (let i = 0; i < x.size; i++) out[i] = data[i] ? 1 : 0
  } else if (INTEGER_TYPES.has(type)) {
    for (let i = 0; i < x.size; i++) out[i] = Math.trunc(data[i])
  } else {
    out.set(data)
  }
  return [ new Tensor(type, out, x.dims) ]
}
