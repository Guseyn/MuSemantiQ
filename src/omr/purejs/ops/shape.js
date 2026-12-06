'use strict'

/**
 * ONNX Shape: the input's shape as an int64 tensor (from `start` to `end`).
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'

export default function shape ([ x ], { start = 0, end }) {
  const dims = x.dims.slice(start, end === undefined ? x.dims.length : end)
  return [ new Tensor('int64', Float64Array.from(dims), [ dims.length ]) ]
}
