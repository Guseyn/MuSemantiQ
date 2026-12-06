'use strict'

/**
 * Pillow's precompute_coeffs + normalize_coeffs_8bpc for one axis.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's image.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import lanczos from '#msq/omr/detector/lanczos.js'
import ONE from '#msq/omr/detector/constants/one.js'

export default function coefficients (inSize, outSize) {
  const scale = inSize / outSize
  const filterscale = Math.max(1, scale)
  const support = 3 * filterscale
  const ksize = Math.ceil(support) * 2 + 1
  const bounds = new Int32Array(outSize * 2)
  const kk = new Int32Array(outSize * ksize)
  const k = new Float64Array(ksize)
  for (let xx = 0; xx < outSize; xx++) {
    const center = (xx + 0.5) * scale
    const ss = 1 / filterscale
    const xmin = Math.max(0, Math.trunc(center - support + 0.5))
    const xmax = Math.min(inSize, Math.trunc(center + support + 0.5)) - xmin
    let ww = 0
    for (let x = 0; x < xmax; x++) {
      k[x] = lanczos((x + xmin - center + 0.5) * ss)
      ww += k[x]
    }
    for (let x = 0; x < xmax; x++) {
      const w = ww !== 0 ? k[x] / ww : k[x]
      kk[xx * ksize + x] =
        w < 0 ? Math.trunc(-0.5 + w * ONE) : Math.trunc(0.5 + w * ONE)
    }
    bounds[xx * 2] = xmin
    bounds[xx * 2 + 1] = xmax
  }
  return { ksize, bounds, kk }
}
