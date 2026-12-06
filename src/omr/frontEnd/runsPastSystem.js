'use strict'

/**
 * Whether a line of ink found through a whole system, from the top line of
 * its first stave to the bottom line of its last, is a stem and not a bar line:
 * it goes on past the system, up to a beam above it or down to a note head
 * below it. A bar line stops at the system's outer lines.
 *
 * A beamed group whose notes go from one stave to the other has stems that
 * cross both staves and the gap between them, and the ink rule of `segment`
 * takes each for a bar line, cutting one measure into several. Its notes are
 * on ledger lines past the outer staff lines, or its beam is: so the stem
 * reaches past them, where a bar line can't.
 *
 * `from` and `to` are the columns the bar line was seen in. True when every
 * column that runs through the system there runs past it too; a column that
 * stops at the outer lines is a bar line, even beside a stem.
 *
 * Not part of MusicOCR's front end: added for MSQ, so that a page without
 * such stems is read exactly as MusicOCR reads it.
 */

import inkRun from '#msq/omr/frontEnd/inkRun.js'

// how much of the system a column covers, at least, to be a line through it
const THROUGH = 0.97
// how far past the system's outer lines a stem is looked for, in staff spaces
const PAST_FROM = 0.3
const PAST_TO = 1
// how much of that stretch it covers, at least
const PAST = 0.95

export default function runsPastSystem (mask, staves, from, to, sp) {
  const top = staves[0].y0
  const bottom = staves[staves.length - 1].y1
  let through = 0
  for (let x = Math.max(0, Math.trunc(from)); x <= Math.min(mask.width - 1, Math.trunc(to)); x++) {
    if (inkRun(mask, x, top + 1, bottom - 1, 0) < THROUGH) {
      continue
    }
    through++
    const above = inkRun(mask, x, top - PAST_TO * sp, top - PAST_FROM * sp, 0)
    const below = inkRun(mask, x, bottom + PAST_FROM * sp, bottom + PAST_TO * sp, 0)
    if (above < PAST && below < PAST) {
      return false
    }
  }
  return through > 0
}
