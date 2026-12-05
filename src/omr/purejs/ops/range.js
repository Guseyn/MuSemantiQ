'use strict'

/**
 * ONNX Range: start, start + delta, … up to, not including, limit.
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import createTypedArray from '#msq/omr/purejs/tensor/createTypedArray.js'

export default function range ([ start, limit, delta ]) {
  const from = start.data[0]
  const step = delta.data[0]
  const length = Math.max(Math.ceil((limit.data[0] - from) / step), 0)
  const out = createTypedArray(start.type, length)
  for (let i = 0; i < length; i++) out[i] = from + i * step
  return [ new Tensor(start.type, out, [ length ]) ]
}
