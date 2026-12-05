'use strict'

/**
 * The fields of one protobuf message between `from` and `to`, in order, as
 * `{ number, wireType, value, from, to }`: `value` for a varint (a Number),
 * `from` and `to` for the bytes of a length-delimited field or of a fixed
 * 32- or 64-bit one. Groups (wire types 3 and 4) are not in ONNX files.
 */

import readVarint from '#msq/omr/purejs/protobuf/readVarint.js'

export default function readFields (bytes, from = 0, to = bytes.length) {
  const fields = []
  let at = from
  while (at < to) {
    const key = readVarint(bytes, at)
    at = key.next
    const number = Math.floor(key.value / 8)
    const wireType = key.value % 8
    if (wireType === 0) {
      const varint = readVarint(bytes, at)
      fields.push({ number, wireType, value: varint.value })
      at = varint.next
    } else if (wireType === 2) {
      const length = readVarint(bytes, at)
      fields.push({ number, wireType, from: length.next, to: length.next + length.value })
      at = length.next + length.value
    } else if (wireType === 5) {
      fields.push({ number, wireType, from: at, to: at + 4 })
      at += 4
    } else if (wireType === 1) {
      fields.push({ number, wireType, from: at, to: at + 8 })
      at += 8
    } else {
      throw new Error(`protobuf: wire type ${wireType} at byte ${at} is not supported`)
    }
  }
  return fields
}
