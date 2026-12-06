'use strict'

/**
 * The row-major strides of a shape: how many elements one step along each
 * axis moves.
 */

export default function stridesOf (dims) {
  const strides = new Array(dims.length)
  let stride = 1
  for (let axis = dims.length - 1; axis >= 0; axis--) {
    strides[axis] = stride
    stride *= dims[axis]
  }
  return strides
}
