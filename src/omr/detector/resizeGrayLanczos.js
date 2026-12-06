'use strict'

/**
 * Resize an 8-bit grey image with Pillow's LANCZOS filter
 * (Image.resize((w, h), Image.LANCZOS) on an "L" image).
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's image.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import clip8 from '#msq/omr/detector/clip8.js'
import coefficients from '#msq/omr/detector/coefficients.js'
import ONE from '#msq/omr/detector/constants/one.js'

export default function resizeGrayLanczos (gray, width, height, outWidth, outHeight) {
  const needH = outWidth !== width
  const needV = outHeight !== height
  const vert = coefficients(height, outHeight)
  let src = gray
  let srcWidth = width
  let rowOffset = 0
  if (needH) {
    // Horizontal pass over only the rows the vertical pass reads
    const first = vert.bounds[0]
    const last =
      vert.bounds[outHeight * 2 - 2] + vert.bounds[outHeight * 2 - 1]
    const horiz = coefficients(width, outWidth)
    const tmp = new Uint8Array(outWidth * (last - first))
    for (let y = 0; y < last - first; y++) {
      const row = (y + first) * width
      for (let xx = 0; xx < outWidth; xx++) {
        const xmin = horiz.bounds[xx * 2]
        const xmax = horiz.bounds[xx * 2 + 1]
        const kOff = xx * horiz.ksize
        let ss = ONE / 2
        for (let x = 0; x < xmax; x++) {
          ss += gray[row + x + xmin] * horiz.kk[kOff + x]
        }
        tmp[y * outWidth + xx] = clip8(ss)
      }
    }
    src = tmp
    srcWidth = outWidth
    rowOffset = first
  }
  if (!needV) {
    return needH ? src : gray.slice()
  }
  const out = new Uint8Array(outWidth * outHeight)
  for (let yy = 0; yy < outHeight; yy++) {
    const ymin = vert.bounds[yy * 2] - rowOffset
    const ymax = vert.bounds[yy * 2 + 1]
    const kOff = yy * vert.ksize
    for (let xx = 0; xx < outWidth; xx++) {
      let ss = ONE / 2
      for (let y = 0; y < ymax; y++) {
        ss += src[(y + ymin) * srcWidth + xx] * vert.kk[kOff + y]
      }
      out[yy * outWidth + xx] = clip8(ss)
    }
  }
  return out
}
