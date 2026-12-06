'use strict'

/**
 * The EXIF data of a JPEG file, the TIFF structure inside its `APP1 Exif`
 * segment, or null when it has none. Only the segments before the image data
 * are looked at, which is where EXIF is.
 */
export default function findJpegExif (bytes) {
  let offset = 2
  while (offset + 4 <= bytes.length && bytes[offset] === 0xff) {
    const marker = bytes[offset + 1]
    if (marker === 0xda || marker === 0xd9) {
      return null
    }
    const length = (bytes[offset + 2] << 8) | bytes[offset + 3]
    const start = offset + 4
    const isExif = marker === 0xe1 && length >= 8 &&
      String.fromCharCode(...bytes.subarray(start, start + 4)) === 'Exif' &&
      bytes[start + 4] === 0 && bytes[start + 5] === 0
    if (isExif) {
      return bytes.subarray(start + 6, offset + 2 + length)
    }
    offset += 2 + length
  }
  return null
}
