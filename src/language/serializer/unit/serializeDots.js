'use strict'

/**
 * How a unit's dots are written: one is `dotted`, more are counted out, none
 * is nothing.
 */

const COUNT_WORDS = { 2: 'two', 3: 'three', 4: 'four' }

export default function serializeDots (numberOfDots) {
  if (!numberOfDots) {
    return null
  }
  if (numberOfDots === 1) {
    return 'dotted'
  }
  return `with ${COUNT_WORDS[numberOfDots] || numberOfDots} dots`
}
