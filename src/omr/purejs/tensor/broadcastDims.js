'use strict'

/**
 * The shape two or more shapes broadcast to (numpy's rules, as ONNX uses
 * them): aligned at the last axis, each axis the larger, where the other is 1.
 */

export default function broadcastDims (...shapes) {
  const rank = Math.max(...shapes.map((dims) => dims.length))
  const dims = new Array(rank).fill(1)
  for (const shape of shapes) {
    for (let axis = 0; axis < shape.length; axis++) {
      const at = rank - shape.length + axis
      const dim = shape[axis]
      if (dim !== 1) {
        if (dims[at] !== 1 && dims[at] !== dim) {
          throw new Error(`pure-JS runtime: shapes [${shapes.map((s) => s.join(',')).join('] and [')}] do not broadcast`)
        }
        dims[at] = dim
      }
    }
  }
  return dims
}
