'use strict'

/**
 * How many tokens have to be inserted, deleted or replaced to turn one list
 * into the other (Levenshtein), tokens compared with ===. Two rows of the
 * table at a time, so a page of a thousand notes needs little memory.
 */

export default function editDistance (from, to) {
  let previous = Array.from({ length: to.length + 1 }, (_, index) => index)
  for (let i = 1; i <= from.length; i++) {
    const current = [ i ]
    for (let j = 1; j <= to.length; j++) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (from[i - 1] === to[j - 1] ? 0 : 1)
      )
    }
    previous = current
  }
  return previous[to.length]
}
