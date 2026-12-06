'use strict'

/**
 * The model's feeds for the tokens `sel` (indices into the page arrays).
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's read.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import TOKEN_KEYS from '#msq/omr/evidence/constants/tokenKeys.js'
import WIDTH from '#msq/omr/evidence/constants/width.js'

export default function windowFeeds (a, sel, lo) {
  const L = sel.length
  const feeds = {}
  for (const k of TOKEN_KEYS) {
    const w = WIDTH[k] ?? 1
    const src = a[k]
    const data = new src.constructor(L * w) // eslint-disable-line new-cap
    sel.forEach((t, j) => {
      for (let c = 0; c < w; c++) {
        data[j * w + c] = src[t * w + c]
      }
    })
    feeds[k] = { data, dims: w === 1 ? [ 1, L ] : [ 1, L, w ] }
  }
  const sys = feeds.sys.data
  for (let j = 0; j < L; j++) {
    sys[j] -= lo
  }
  const col = feeds.col.data
  const minCol = Math.min(...col)
  for (let j = 0; j < L; j++) {
    col[j] -= minCol
  }
  feeds.cls_mask = { data: new Int8Array(L), dims: [ 1, L ] }
  feeds.attr_mask = { data: new Int8Array(L), dims: [ 1, L ] }
  feeds.pad = { data: new Uint8Array(L), dims: [ 1, L ] }
  return feeds
}
