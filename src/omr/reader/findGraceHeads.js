'use strict'

/**
 * Grace notes the evidence model read as ordinary notes: on a page with few
 * notes, it has little to compare them with. They are drawn smaller, about
 * three quarters of the size of the notes they lean on, and the detector's box
 * of a head shows it.
 *
 * On each stave, the heights of its heads, sorted, are looked at for a jump
 * between two sizes: two neighbours the larger of which is at least `JUMP`
 * times the other. A stave of ordinary notes has none, as its heads differ by
 * a pixel or two. The heads below the jump, smaller than `SMALL` staff spaces
 * too, are grace notes, with heads of ordinary size on the same stave: their
 * reading is changed before the rhythm is decoded, so they take no time.
 *
 * Only on a page with a staff space of `SMALLEST_SPACE` pixels or more, where a
 * box is a few pixels off at most. Changes `rd.tok` in place and returns how
 * many heads were changed. Not part of MusicOCR's reader: added for MSQ. A
 * stave whose heads are all of one size is read exactly as MusicOCR reads it.
 */

import clsOf from '#msq/omr/reader/clsOf.js'
import fam from '#msq/omr/reader/fam.js'
import real from '#msq/omr/reader/real.js'

const JUMP = 1.2
const SMALL = 1
const SMALLEST_SPACE = 10

export default function findGraceHeads (rd) {
  const L = rd.layout
  const heads = L.syms.filter((symbol) => symbol.staff >= 0 && rd.tok.has(symbol.i) && real(rd, symbol.i) && fam(clsOf(rd, symbol.i)) === 'note' && rd.tok.get(symbol.i).grace)
  const byStaff = new Map()
  for (const head of heads) {
    byStaff.set(head.staff, [ ...(byStaff.get(head.staff) || []), head ])
  }
  let changed = 0
  for (const [ staff, staffHeads ] of byStaff) {
    const sp = L.staves[staff].sp
    if (sp < SMALLEST_SPACE || staffHeads.length < 2) {
      continue
    }
    const height = (head) => head.box[3] - head.box[1]
    const sorted = [ ...staffHeads ].sort((one, other) => height(one) - height(other))
    let cut = -1
    for (let index = 1; index < sorted.length; index++) {
      if (height(sorted[index]) >= JUMP * height(sorted[index - 1])) {
        cut = index
        break
      }
    }
    if (cut < 0) {
      continue
    }
    for (const head of sorted.slice(0, cut)) {
      const reading = rd.tok.get(head.i)
      if (height(head) < SMALL * sp && reading.grace.v === 'none') {
        reading.grace.v = 'acc'
        changed++
      }
    }
  }
  return changed
}
