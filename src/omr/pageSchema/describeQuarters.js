'use strict'

/**
 * A length in quarter notes, in words for a comment: `1 quarter`, `3/2
 * quarters`, `1/3 of a quarter`.
 */

import formatFraction from '#msq/omr/fraction/formatFraction.js'

export default function describeQuarters (length) {
  if (length.n < length.d) {
    return `${formatFraction(length)} of a quarter`
  }
  return `${formatFraction(length)} quarter${length.n === length.d ? '' : 's'}`
}
