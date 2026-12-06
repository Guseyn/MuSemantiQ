'use strict'

/**
 * A fraction as a reading writes it: `'3/2'`, or `'2'` for a whole number.
 */
export default function formatFraction ({ n, d }) {
  return d === 1 ? `${n}` : `${n}/${d}`
}
