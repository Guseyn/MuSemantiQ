'use strict'

/**
 * The strides to read a tensor of shape `dims` as if it had the larger shape
 * `outDims`: 0 along the axes it is broadcast over.
 */

import stridesOf from '#msq/omr/purejs/tensor/stridesOf.js'

export default function broadcastStrides (dims, outDims) {
  const own = stridesOf(dims)
  const strides = new Array(outDims.length).fill(0)
  for (let axis = 0; axis < dims.length; axis++) {
    const at = outDims.length - dims.length + axis
    strides[at] = dims[axis] === 1 ? 0 : own[axis]
  }
  return strides
}
