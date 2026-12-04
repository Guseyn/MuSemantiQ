'use strict'

/**
 * The differences between two JSON values where numbers may differ a little.
 *
 * Two ONNX runtimes (onnxruntime-web here, onnxruntime-node upstream) give the
 * same networks' outputs to about 1e-6, not to the last bit. Most of that
 * disappears in the values upstream rounds, but not all: an unrounded box, or
 * a confidence that lands next to a rounding boundary, can differ. So numbers
 * match when they are within `tolerance` of each other, relative to the larger
 * of 1 and their size (1/1000 by default: a tenth of a pixel on a 100 px box, or
 * the last digit of a rounded confidence). Everything else (keys, lengths,
 * strings, booleans, nulls) must be equal.
 *
 * Returns `{ differences, nearNumbers }`: up to `limit` differences, each a
 * path and the two values, and how many numbers matched only loosely.
 */
export default function compareJsonNumbersLoosely (got, want, { tolerance = 1e-3, limit = 10 } = {}) {
  const differences = []
  let nearNumbers = 0
  const differ = (where, one, other) => {
    if (differences.length < limit) {
      differences.push({ where, got: one, want: other })
    }
  }
  const walk = (one, other, where) => {
    if (typeof one === 'number' && typeof other === 'number') {
      if (one !== other) {
        if (Math.abs(one - other) <= tolerance * Math.max(1, Math.abs(one), Math.abs(other))) {
          nearNumbers++
        } else {
          differ(where, one, other)
        }
      }
      return
    }
    if (one === null || other === null || typeof one !== 'object' || typeof other !== 'object') {
      if (one !== other) {
        differ(where, one, other)
      }
      return
    }
    if (Array.isArray(one) !== Array.isArray(other)) {
      differ(where, one, other)
      return
    }
    const keys = new Set([ ...Object.keys(one), ...Object.keys(other) ])
    if (Array.isArray(one) && one.length !== other.length) {
      differ(`${where}.length`, one.length, other.length)
    }
    for (const key of keys) {
      if (!(key in one) || !(key in other)) {
        differ(`${where}.${key}`, one[key], other[key])
        continue
      }
      walk(one[key], other[key], `${where}.${key}`)
    }
  }
  walk(got, want, '$')
  return { differences, nearNumbers }
}
