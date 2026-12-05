'use strict'

/**
 * ONNX Clip: each value kept between `min` and `max` (inputs from opset 11;
 * either may be left out).
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import createTypedArray from '#msq/omr/purejs/tensor/createTypedArray.js'

export default function clip ([ x, minTensor, maxTensor ]) {
  const low = minTensor ? minTensor.data[0] : -Infinity
  const high = maxTensor ? maxTensor.data[0] : Infinity
  const out = createTypedArray(x.type, x.size)
  for (let i = 0; i < x.size; i++) out[i] = Math.min(Math.max(x.data[i], low), high)
  return [ new Tensor(x.type, out, x.dims) ]
}
