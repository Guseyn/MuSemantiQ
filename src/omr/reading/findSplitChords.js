'use strict'

/**
 * Chords with a second in them, read as two notes one after the other. The
 * two heads of a second can't sit side by side on one side of the stem, so
 * one of them is printed on the other side, a head's width away; the reader
 * sometimes takes the heads on each side for a unit of their own.
 *
 * Two notes next to each other in a voice are a candidate when they are about
 * a head's width apart (`APART`, in staff spaces) with the same value, and either
 * a note of one is a second from a note of the other, which is why a head is
 * moved, or the reader put them at the same time. Fast notes can be that close
 * on a small page, so the picture decides: a chord has one stem by its heads,
 * two notes have two. A candidate with exactly one stem in reach is a chord.
 *
 * `image` is the grayscale picture, `rd` what `readRevised` gave for it, and
 * `placed` what `listPlacedEvents` gives. Returns `[ [ first, second ] ]`, the
 * ids of the two events of each chord.
 */

import diatonicStepOfNote from '#msq/omr/pageSchema/diatonicStepOfNote.js'

// how far apart, across, the two heads of a second are, in staff spaces: a
// head's width, about 1.2. Two heads read at the same place are not a moved
// head, and notes that follow each other are farther apart
const APART = [ 0.8, 1.8 ]
// how dark a pixel of a stem is, at least (0 black, 255 white)
const INK = 128
// how long a vertical line is, at least, to be a stem, in staff spaces
const STEM_LENGTH = 2.5
// how wide a stem is, at most, in staff spaces; heads stacked touching each
// other make a tall run of ink too, but a wide one
const STEM_WIDTH = 0.4
// how far beyond the heads a stem is looked for, in staff spaces
const AROUND = 0.9
// how far above and below the stave a stem is looked for, in staff spaces
const REACH = 5

export default function findSplitChords (image, rd, reading, placed) {
  const sp = rd.layout.sp
  const where = new Map(placed.events.map((event) => [ event.id, event ]))
  const pairs = []
  for (const measure of reading.measures) {
    for (const stave of measure.staves) {
      for (const voice of (stave ? stave.voices : [])) {
        const events = voice.events.filter((event) => event.kind !== 'gap')
        for (let index = 1; index < events.length; index++) {
          const [ one, other ] = [ events[index - 1], events[index] ]
          const at = where.get(one.id)
          if (at && candidate(one, other, sp) && stemsBy(image, rd.layout.staves[at.staff], Math.min(one.x, other.x), Math.max(one.x, other.x), sp) === 1) {
            pairs.push([ one.id, other.id ])
            index++
          }
        }
      }
    }
  }
  return pairs
}

function candidate (one, other, sp) {
  if (
    one.kind !== 'note' || other.kind !== 'note' || one.grace || other.grace || one.copied || other.copied ||
    typeof one.x !== 'number' || typeof other.x !== 'number' ||
    Math.abs(other.x - one.x) < APART[0] * sp || Math.abs(other.x - one.x) > APART[1] * sp ||
    one.type !== other.type || one.dots !== other.dots || Boolean(one.tuplet) !== Boolean(other.tuplet)
  ) {
    return false
  }
  if (one.onset !== null && one.onset === other.onset) {
    return true
  }
  const steps = one.notes.map(diatonicStepOfNote)
  return other.notes.some((note) => steps.some((step) => Math.abs(step - diatonicStepOfNote(note)) === 1))
}

// how many stems (narrow runs of columns with a long vertical line) there are by the heads
function stemsBy (image, stave, left, right, sp) {
  if (!stave) {
    return 0
  }
  const top = Math.max(0, Math.round(stave.y0 - REACH * sp))
  const bottom = Math.min(image.height - 1, Math.round(stave.y1 + REACH * sp))
  let stems = 0
  let width = 0
  const end = () => {
    if (width > 0 && width <= Math.max(1, STEM_WIDTH * sp)) {
      stems++
    }
    width = 0
  }
  for (let x = Math.max(0, Math.round(left - AROUND * sp)); x <= Math.min(image.width - 1, Math.round(right + AROUND * sp)); x++) {
    let longest = 0
    let run = 0
    for (let y = top; y <= bottom; y++) {
      run = image.data[y * image.width + x] < INK ? run + 1 : 0
      longest = Math.max(longest, run)
    }
    if (longest >= STEM_LENGTH * sp) {
      width++
    } else {
      end()
    }
  }
  end()
  return stems
}
