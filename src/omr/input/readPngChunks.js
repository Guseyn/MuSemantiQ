'use strict'

/**
 * The chunks of a PNG file that decoding needs: the header, the palette and
 * its transparency, the image data (all IDAT chunks joined) and EXIF data.
 * Every chunk's CRC is checked, so a damaged file says so instead of decoding
 * into noise.
 */

import crc32 from '#msq/omr/input/crc32.js'

const SIGNATURE = [ 137, 80, 78, 71, 13, 10, 26, 10 ]

export default function readPngChunks (bytes) {
  if (!SIGNATURE.every((byte, index) => bytes[index] === byte)) {
    throw new Error('This is not a PNG file')
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const chunks = { header: null, palette: null, transparency: null, exif: null, data: [] }
  let offset = 8
  while (offset + 12 <= bytes.length) {
    const length = view.getUint32(offset)
    const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8))
    const start = offset + 8
    const end = start + length
    if (end + 4 > bytes.length) {
      throw new Error(`The PNG file is cut short, in its ${type} chunk`)
    }
    if (crc32(bytes, offset + 4, end) !== view.getUint32(end)) {
      throw new Error(`The PNG file is damaged: its ${type} chunk does not match its checksum`)
    }
    const body = bytes.subarray(start, end)
    if (type === 'IHDR') {
      chunks.header = {
        width: view.getUint32(start),
        height: view.getUint32(start + 4),
        bitDepth: body[8],
        colorType: body[9],
        interlace: body[12]
      }
    } else if (type === 'PLTE') {
      chunks.palette = body
    } else if (type === 'tRNS') {
      chunks.transparency = body
    } else if (type === 'eXIf') {
      chunks.exif = body
    } else if (type === 'IDAT') {
      chunks.data.push(body)
    } else if (type === 'IEND') {
      break
    }
    offset = end + 4
  }
  if (!chunks.header) {
    throw new Error('The PNG file has no header (IHDR)')
  }
  if (chunks.data.length === 0) {
    throw new Error('The PNG file has no image data (IDAT)')
  }
  return chunks
}
