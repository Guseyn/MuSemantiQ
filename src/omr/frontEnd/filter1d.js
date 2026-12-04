'use strict'

/**
 * scipy.ndimage 1-D min / max / mean filter along one axis, mode "reflect".
 * The window of output i is input [i - (n//2 + origin), i + (n - n//2 - 1 - origin)].
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's ink.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import reflect from '#msq/omr/frontEnd/reflect.js'

export default function filter1d (src, width, height, axis, size, origin, op) {
  const out = new Float32Array(src.length)
  const before = Math.floor(size / 2) + origin
  const len = axis === 0 ? height : width
  const lines = axis === 0 ? width : height
  const buf = new Float64Array(len + size)
  for (let line = 0; line < lines; line++) {
    const at = (i) => (axis === 0 ? i * width + line : line * width + i)
    for (let i = -before; i < len + size - before; i++) {
      buf[i + before] = src[at(reflect(i, len))]
    }
    for (let i = 0; i < len; i++) {
      let v = op === 'mean' ? 0 : buf[i]
      for (let j = 0; j < size; j++) {
        const u = buf[i + j]
        if (op === 'max') {
          v = u > v ? u : v
        } else if (op === 'min') {
          v = u < v ? u : v
        } else {
          v += u
        }
      }
      out[at(i)] = op === 'mean' ? v / size : v
    }
  }
  return out
}
