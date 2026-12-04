'use strict'

/**
 * The CRC-32 of some bytes, as PNG checks its chunks with it.
 */
let table = null

export default function crc32 (bytes, start = 0, end = bytes.length) {
  if (table === null) {
    table = new Uint32Array(256)
    for (let n = 0; n < 256; n++) {
      let c = n
      for (let k = 0; k < 8; k++) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
      }
      table[n] = c >>> 0
    }
  }
  let crc = 0xffffffff
  for (let index = start; index < end; index++) {
    crc = table[(crc ^ bytes[index]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}
