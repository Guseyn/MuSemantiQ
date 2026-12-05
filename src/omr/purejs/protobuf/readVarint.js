'use strict'

/**
 * One protobuf varint at `at`: `{ value, next }`, the value a Number. ONNX
 * keeps sizes, enums and int64 data in varints; they fit a Number up to 2^53,
 * and a negative int64 (ten bytes, two's complement) comes back negative.
 */

export default function readVarint (bytes, at) {
  let low = 0
  let high = 0
  let shift = 0
  let position = at
  let byte
  do {
    byte = bytes[position++]
    if (shift < 28) {
      low |= (byte & 0x7f) << shift
    } else if (shift === 28) {
      low |= (byte & 0x0f) << 28
      high |= (byte & 0x7f) >> 4
    } else {
      high |= (byte & 0x7f) << (shift - 32)
    }
    shift += 7
  } while (byte >= 0x80)
  const value = (high | 0) * 4294967296 + (low >>> 0)
  return { value, next: position }
}
