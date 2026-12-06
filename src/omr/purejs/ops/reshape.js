'use strict'

/**
 * ONNX Reshape: the same values in another shape. A 0 keeps the input's size
 * on that axis (unless `allowzero`), a −1 takes what is left.
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import toNumbers from '#msq/omr/purejs/tensor/toNumbers.js'

export default function reshape ([ x, shape ], { allowzero = 0 }) {
  const dims = toNumbers(shape).map((dim, axis) => dim === 0 && !allowzero ? x.dims[axis] : dim)
  const unknown = dims.indexOf(-1)
  if (unknown >= 0) {
    const known = dims.reduce((product, dim) => dim === -1 ? product : product * dim, 1)
    dims[unknown] = known === 0 ? 0 : x.size / known
  }
  return [ new Tensor(x.type, x.data, dims) ]
}
