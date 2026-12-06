'use strict'

/**
 * The Numbers of a packed repeated varint field, or of one unpacked element
 * (`field.value`), as ONNX writes `ints`, `dims` and `int64_data` both ways.
 */

import readVarint from '#msq/omr/purejs/protobuf/readVarint.js'

export default function readPackedVarints (bytes, field) {
  if (field.wireType === 0) {
    return [ field.value ]
  }
  const values = []
  let at = field.from
  while (at < field.to) {
    const varint = readVarint(bytes, at)
    values.push(varint.value)
    at = varint.next
  }
  return values
}
