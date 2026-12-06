'use strict'

/**
 * A tensor fed to a session, in the runtime's own form: an int64 tensor's
 * BigInt64Array (or Numbers) becomes a Float64Array, a bool one a Uint8Array.
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'

export default function fromOrtLike (tensor) {
  if (tensor.type === 'int64' && !(tensor.data instanceof Float64Array)) {
    return new Tensor('int64', Float64Array.from(tensor.data, Number), tensor.dims)
  }
  if (tensor.type === 'bool' && !(tensor.data instanceof Uint8Array)) {
    return new Tensor('bool', Uint8Array.from(tensor.data, (value) => value ? 1 : 0), tensor.dims)
  }
  return tensor instanceof Tensor ? tensor : new Tensor(tensor.type, tensor.data, tensor.dims)
}
