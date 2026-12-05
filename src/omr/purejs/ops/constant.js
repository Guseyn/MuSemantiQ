'use strict'

/**
 * ONNX Constant: its `value` tensor, or a single float or int.
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'

export default function constant (inputs, attributes) {
  if (attributes.value) return [ attributes.value ]
  if (attributes.value_float !== undefined) return [ new Tensor('float32', Float32Array.of(attributes.value_float), []) ]
  if (attributes.value_int !== undefined) return [ new Tensor('int64', Float64Array.of(attributes.value_int), []) ]
  if (attributes.value_ints) return [ new Tensor('int64', Float64Array.from(attributes.value_ints), [ attributes.value_ints.length ]) ]
  throw new Error('pure-JS runtime: a Constant without a value it can read')
}
