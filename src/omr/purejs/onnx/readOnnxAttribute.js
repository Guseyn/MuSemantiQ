'use strict'

/**
 * A node's AttributeProto as `{ name, value }`: a Number, a string, an array
 * of Numbers, or a Tensor, whichever of its fields is set.
 */

import readFields from '#msq/omr/purejs/protobuf/readFields.js'
import readPackedVarints from '#msq/omr/purejs/protobuf/readPackedVarints.js'
import readText from '#msq/omr/purejs/protobuf/readText.js'
import readOnnxTensor from '#msq/omr/purejs/onnx/readOnnxTensor.js'

export default function readOnnxAttribute (bytes, from, to) {
  let name = null
  let value = null
  const list = []
  let isList = false
  for (const field of readFields(bytes, from, to)) {
    if (field.number === 1) name = readText(bytes, field)
    if (field.number === 2) value = new DataView(bytes.buffer, bytes.byteOffset + field.from, 4).getFloat32(0, true)
    if (field.number === 3) value = field.value
    if (field.number === 4) value = readText(bytes, field)
    if (field.number === 5) value = readOnnxTensor(bytes, field.from, field.to).tensor
    if (field.number === 6) throw new Error(`pure-JS runtime: attribute ${name} holds a graph, which it does not run`)
    if (field.number === 7) {
      isList = true
      const view = new DataView(bytes.buffer, bytes.byteOffset + field.from, field.to - field.from)
      for (let at = 0; at < view.byteLength; at += 4) list.push(view.getFloat32(at, true))
    }
    if (field.number === 8) {
      isList = true
      list.push(...readPackedVarints(bytes, field))
    }
    if (field.number === 9) {
      isList = true
      list.push(readText(bytes, field))
    }
  }
  return { name, value: isList ? list : value }
}
