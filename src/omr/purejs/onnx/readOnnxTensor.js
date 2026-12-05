'use strict'

/**
 * A TensorProto (a weight, or the value of a Constant) as a Tensor. Its data
 * is in `raw_data` (little-endian) or in the typed repeated fields; tensors
 * kept outside the file (`external_data`) are not supported, the networks
 * have none.
 */

import ONNX_DATA_TYPES from '#msq/omr/purejs/onnx/onnxDataTypes.js'
import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import createTypedArray from '#msq/omr/purejs/tensor/createTypedArray.js'
import readFields from '#msq/omr/purejs/protobuf/readFields.js'
import readPackedVarints from '#msq/omr/purejs/protobuf/readPackedVarints.js'
import readText from '#msq/omr/purejs/protobuf/readText.js'

const RAW_ARRAYS = {
  float32: Float32Array,
  float64: Float64Array,
  int32: Int32Array,
  int16: Int16Array,
  int8: Int8Array,
  uint8: Uint8Array,
  bool: Uint8Array
}

function fromRaw (bytes, field, type, size) {
  const copy = bytes.slice(field.from, field.to)
  if (type === 'int64') {
    return Float64Array.from(new BigInt64Array(copy.buffer, 0, size), Number)
  }
  return new RAW_ARRAYS[type](copy.buffer, 0, size)
}

export default function readOnnxTensor (bytes, from, to) {
  const dims = []
  let type = null
  let name = ''
  let raw = null
  const floats = []
  const integers = []
  const doubles = []
  for (const field of readFields(bytes, from, to)) {
    if (field.number === 1) dims.push(...readPackedVarints(bytes, field))
    if (field.number === 2) type = ONNX_DATA_TYPES[field.value]
    if (field.number === 8) name = readText(bytes, field)
    if (field.number === 9) raw = field
    if (field.number === 13) throw new Error(`pure-JS runtime: tensor ${name} keeps its data outside the file`)
    if (field.number === 4) {
      const view = new DataView(bytes.buffer, bytes.byteOffset + field.from, field.to - field.from)
      for (let at = 0; at < view.byteLength; at += 4) floats.push(view.getFloat32(at, true))
    }
    if (field.number === 5 || field.number === 7) integers.push(...readPackedVarints(bytes, field))
    if (field.number === 10) {
      const view = new DataView(bytes.buffer, bytes.byteOffset + field.from, field.to - field.from)
      for (let at = 0; at < view.byteLength; at += 8) doubles.push(view.getFloat64(at, true))
    }
  }
  if (!type) {
    throw new Error(`pure-JS runtime: tensor ${name} has a data type it does not support`)
  }
  const size = dims.reduce((product, dim) => product * dim, 1)
  let data
  if (raw) {
    data = fromRaw(bytes, raw, type, size)
  } else {
    data = createTypedArray(type, size)
    data.set(type === 'float32' ? floats : type === 'float64' ? doubles : integers)
  }
  return { name, tensor: new Tensor(type, data, dims) }
}
