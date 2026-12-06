'use strict'

/**
 * Negative when `one` is less than `other`, zero when they are equal, positive
 * when it is greater.
 */
export default function compareFractions (one, other) {
  return one.n * other.d - other.n * one.d
}
