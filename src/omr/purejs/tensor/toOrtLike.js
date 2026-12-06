'use strict'

/**
 * A tensor a session returns, as onnxruntime would: an int64 tensor holds a
 * BigInt64Array, a bool one a Uint8Array.
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'

export default function toOrtLike (tensor) {
  if (tensor.type === 'int64') {
    return new Tensor('int64', BigInt64Array.from(tensor.data, (value) => BigInt(value)), tensor.dims)
  }
  return tensor
}
