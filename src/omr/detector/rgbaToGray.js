'use strict'

/**
 * RGBA bytes → 8-bit grey, as Pillow's convert("L") (ITU-R 601-2 luma).
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's image.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function rgbaToGray (rgba, width, height) {
  const gray = new Uint8Array(width * height)
  for (let i = 0, o = 0; i < gray.length; i++, o += 4) {
    gray[i] =
      (rgba[o] * 19595 + rgba[o + 1] * 38470 + rgba[o + 2] * 7471 + 0x8000) >>
      16
  }
  return gray
}
