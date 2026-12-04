'use strict'

/**
 * Row j of a [1, L, C] output as a plain array.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's read.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function row (out, name, j) {
  const t = out[name]
  const c = t.dims[2]
  return Array.from(t.data.subarray(j * c, (j + 1) * c))
}
