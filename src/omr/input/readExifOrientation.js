'use strict'

/**
 * The orientation EXIF data gives a picture, 1 to 8 (1: as stored), from the
 * TIFF structure EXIF is kept in. 1 when there is none or it cannot be read:
 * a broken tag must not stop a page from being read.
 *
 * Cameras and phones store a photo as the sensor saw it and say in this tag how
 * to turn it; a page photographed sideways is still upright once it is applied.
 */
export default function readExifOrientation (tiff) {
  if (!tiff || tiff.length < 8) {
    return 1
  }
  const view = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength)
  const order = String.fromCharCode(tiff[0], tiff[1])
  if (order !== 'II' && order !== 'MM') {
    return 1
  }
  const little = order === 'II'
  const firstDirectory = view.getUint32(4, little)
  if (firstDirectory + 2 > tiff.length) {
    return 1
  }
  const entries = view.getUint16(firstDirectory, little)
  for (let index = 0; index < entries; index++) {
    const at = firstDirectory + 2 + index * 12
    if (at + 12 > tiff.length) {
      return 1
    }
    if (view.getUint16(at, little) === 0x0112) {
      const orientation = view.getUint16(at + 8, little)
      return orientation >= 1 && orientation <= 8 ? orientation : 1
    }
  }
  return 1
}
