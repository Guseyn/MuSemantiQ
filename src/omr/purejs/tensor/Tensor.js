'use strict'

/**
 * A tensor of the pure-JS runtime, made like onnxruntime's:
 * `new Tensor(type, data, dims)`. `type` is an ONNX type name ('float32',
 * 'int64', 'int32', 'int16', 'int8', 'uint8', 'bool', 'float64'), `data` a
 * typed array of `size` elements in row-major order, `dims` the shape.
 *
 * Inside the runtime an int64 tensor holds a Float64Array (its values are
 * indices and sizes, far below 2^53); at the edges it is a BigInt64Array, as
 * onnxruntime gives and takes it. A bool tensor holds a Uint8Array of 0 and 1.
 */

export default class Tensor {
  constructor (type, data, dims) {
    this.type = type
    this.data = data
    this.dims = Array.from(dims, Number)
    this.size = this.dims.reduce((product, dim) => product * dim, 1)
  }
}
