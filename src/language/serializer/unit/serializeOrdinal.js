'use strict'

/**
 * `1st`, `2nd`, `3rd`, `4th` — how the language counts notes in a chord, from
 * an index counted from zero.
 */

const SUFFIXES = { 1: 'st', 2: 'nd', 3: 'rd' }

export default function serializeOrdinal (index) {
  const number = index + 1
  const teen = number % 100
  if (teen >= 11 && teen <= 13) {
    return `${number}th`
  }
  return `${number}${SUFFIXES[number % 10] || 'th'}`
}
