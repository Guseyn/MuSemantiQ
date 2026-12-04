'use strict'

/**
 * ------------------------------------------------------------------ systems
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function leftSpan (a, b, pageLeft, lines = false) {
  const sp = (a.sp + b.sp) / 2
  const start = (st) =>
    lines && st.lineX0 !== null ? Math.max(st.x0, st.lineX0) : st.x0
  return [
    Math.trunc(Math.min(pageLeft, a.x0, b.x0) - 3 * sp),
    Math.trunc(Math.min(start(a), start(b)) + sp),
  ]
}
