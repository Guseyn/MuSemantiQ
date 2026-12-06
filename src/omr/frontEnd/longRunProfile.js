'use strict'

/**
 * Per row: share of the width covered by runs ≥ minRun, and their x-extent.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's staves.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function longRunProfile (ink, width, height, minRun) {
  const coverage = new Float64Array(height)
  const x0 = new Int32Array(height).fill(width)
  const x1 = new Int32Array(height)
  for (let y = 0; y < height; y++) {
    const row = y * width
    let sum = 0
    let x = 0
    while (x < width) {
      if (!ink[row + x]) {
        x++
        continue
      }
      const start = x
      while (x < width && ink[row + x]) {
        x++
      }
      if (x - start >= minRun) {
        sum += x - start
        if (start < x0[y]) {
          x0[y] = start
        }
        if (x > x1[y]) {
          x1[y] = x
        }
      }
    }
    coverage[y] = sum / width
  }
  return { coverage, x0, x1 }
}
