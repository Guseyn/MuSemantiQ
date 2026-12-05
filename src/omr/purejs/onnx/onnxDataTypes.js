'use strict'

/**
 * ONNX TensorProto.DataType codes, as the runtime's type names, for the types
 * the recognition networks use.
 */

const ONNX_DATA_TYPES = {
  1: 'float32',
  2: 'uint8',
  3: 'int8',
  5: 'int16',
  6: 'int32',
  7: 'int64',
  9: 'bool',
  11: 'float64'
}

export default ONNX_DATA_TYPES
