'use strict'

/**
 * Join a command's head, its scope and its range: the head and scope on one
 * line, then a range that fits in one clause on that same line, or one line per
 * end when they are named apart. `tail` is what follows the range, such as a
 * nudge, on the last line or a line of its own.
 */
export default function writeCommand (head, scope, range, tail = []) {
  const first = [ head, scope ].filter(Boolean).join(' ')
  if (range.length === 1) {
    return [ [ first, range[0], ...tail ].filter(Boolean).join(' ') ]
  }
  return [ first, ...range, ...tail.filter(Boolean) ]
}
