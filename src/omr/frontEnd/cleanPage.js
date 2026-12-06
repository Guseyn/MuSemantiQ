'use strict'

/**
 * The page as black ink on white for the staff-line finder: the paper's
 * large-scale shading divided out, then the page-relative ink threshold.
 * Returns a grey page (0 ink / 255 paper).
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's ink.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import filter1d from '#msq/omr/frontEnd/filter1d.js'
import inkMask from '#msq/omr/frontEnd/inkMask.js'

export default function cleanPage (img) {
  const { width: W, height: H } = img
  const k = Math.max(15, Math.trunc(Math.min(W, H) / 30)) | 1
  const sw = Math.ceil(W / 4)
  const sh = Math.ceil(H / 4)
  let small = new Float32Array(sw * sh)
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      small[y * sw + x] = img.data[y * 4 * W + x * 4]
    }
  }
  const s = Math.max(3, Math.floor(k / 4))
  // grey_closing = grey_dilation (origin flipped, -1 for even sizes) then
  // grey_erosion (origin 0), each separable over both axes
  const dOrigin = s % 2 ? 0 : -1
  for (const axis of [ 0, 1 ]) {
    small = filter1d(small, sw, sh, axis, s, dOrigin, 'max')
  }
  for (const axis of [ 0, 1 ]) {
    small = filter1d(small, sw, sh, axis, s, 0, 'min')
  }
  for (const axis of [ 0, 1 ]) {
    small = filter1d(small, sw, sh, axis, s, 0, 'mean')
  }
  const flat = new Float32Array(W * H)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const bg = Math.max(small[(y >> 2) * sw + (x >> 2)], 1)
      const v = Math.fround(Math.fround(img.data[y * W + x] / bg) * 255)
      flat[y * W + x] = Math.min(255, Math.max(0, v))
    }
  }
  const mask = inkMask({ data: flat, width: W, height: H })
  const out = new Uint8Array(W * H)
  for (let i = 0; i < out.length; i++) {
    out[i] = mask.data[i] ? 0 : 255
  }
  return { data: out, width: W, height: H }
}
