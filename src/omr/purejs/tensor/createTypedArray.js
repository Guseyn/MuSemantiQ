'use strict'

/**
 * An empty typed array of `length` elements for a tensor of `type`, as the
 * runtime keeps it inside (an int64 as a Float64Array of whole numbers).
 */

const ARRAYS = {
  float32: Float32Array,
  float64: Float64Array,
  int64: Float64Array,
  int32: Int32Array,
  int16: Int16Array,
  int8: Int8Array,
  uint8: Uint8Array,
  bool: Uint8Array
}

export default function createTypedArray (type, length) {
  const TypedArray = ARRAYS[type]
  if (!TypedArray) {
    throw new Error(`pure-JS runtime: tensors of type ${type} are not supported`)
  }
  return new TypedArray(length)
}
