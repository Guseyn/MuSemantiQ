'use strict'

/**
 * The page with a scan's frame painted the paper's tone.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's ink.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import dark from '#msq/omr/frontEnd/dark.js'
import frame from '#msq/omr/frontEnd/frame.js'
import median from '#msq/omr/common/median.js'

export default function unframe (img) {
  const [ x0, y0, x1, y1 ] = frame(dark(img))
  const { width: W, height: H } = img
  if ((x0 === 0 && y0 === 0 && x1 === W && y1 === H) || x1 <= x0 || y1 <= y0) {
    return img
  }
  const inside = []
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      inside.push(img.data[y * W + x])
    }
  }
  let fill = median(inside)
  const out = new img.data.constructor(img.data.length) // eslint-disable-line new-cap
  if (out instanceof Uint8Array) {
    fill = Math.trunc(fill)
  }
  out.fill(fill)
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      out[y * W + x] = img.data[y * W + x]
    }
  }
  return { data: out, width: W, height: H }
}
