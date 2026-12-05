'use strict'

/**
 * An axis as ONNX gives it (negative counts from the end) as an index into a
 * shape of `rank` axes.
 */

export default function normalizeAxis (axis, rank) {
  return axis < 0 ? axis + rank : axis
}
