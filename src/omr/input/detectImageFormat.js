'use strict'

/**
 * What kind of file some bytes are, by their first bytes: `png`, `jpeg`,
 * `pdf`, or another picture format by name (`gif`, `webp`, `bmp`, `tiff`), or
 * null when it is none of these.
 */
export default function detectImageFormat (bytes) {
  const starts = (...expected) => expected.every((byte, index) => bytes[index] === byte)
  const text = (from, to) => String.fromCharCode(...bytes.subarray(from, to))
  if (starts(0x89, 0x50, 0x4e, 0x47)) {
    return 'png'
  }
  if (starts(0xff, 0xd8, 0xff)) {
    return 'jpeg'
  }
  if (text(0, 5) === '%PDF-') {
    return 'pdf'
  }
  if (text(0, 4) === 'GIF8') {
    return 'gif'
  }
  if (text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP') {
    return 'webp'
  }
  if (text(0, 2) === 'BM') {
    return 'bmp'
  }
  if (text(0, 4) === 'II*\u0000' || text(0, 4) === 'MM\u0000*') {
    return 'tiff'
  }
  return null
}
