'use strict'

/**
 * The values of a small tensor (a shape, axes, indices) as plain Numbers.
 */

export default function toNumbers (tensor) {
  return Array.from(tensor.data, Number)
}
