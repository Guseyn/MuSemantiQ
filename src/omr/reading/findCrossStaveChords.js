'use strict'

/**
 * The chords printed across two staves of a part: notes on one stave and
 * notes on the next, at the same place, joined by one stem that crosses the
 * gap between the staves. The reader reads each stave on its own, so such a
 * chord comes out as two, one on each stave, with the right pitches and the
 * right time, and nothing that says they are one.
 *
 * What says so is on the picture: a line of ink from the bottom of the upper
 * stave to the top of the lower one, by the notes. Nothing else crosses the
 * whole gap there but a bar line, and the columns of bar lines the detector
 * found are left out. A stem of a beamed group that reaches the other stave
 * has no note there at the same place, so it is not taken for a chord.
 *
 * `image` is the grayscale picture, `rd` what `readRevised` gave for it (its
 * layout and symbols, in the picture's pixels), and `placed` what
 * `listPlacedEvents` gives. Returns `[ { upper, lower } ]`, the ids of the two
 * events of each chord, in page order.
 */

import clsOf from '#msq/omr/reader/clsOf.js'
import fam from '#msq/omr/reader/fam.js'

// how dark a pixel of a stem is, at least (0 black, 255 white)
const INK = 160
// how much of the gap the line covers, at least: a stem is unbroken
const COVERED = 0.92
// how far from a note head its stem can be, in staff spaces
const STEM_REACH = 1.3
// how far apart, across, the two halves of a chord can be, in staff spaces
const SAME_PLACE = 1
// how close to a bar line a column can't be a stem's, in staff spaces
const BAR_LINE_CLEARANCE = 0.6

export default function findCrossStaveChords (image, rd, reading, placed) {
  const layout = rd.layout
  const eventById = new Map()
  for (const measure of reading.measures) {
    for (const stave of measure.staves) {
      for (const voice of (stave ? stave.voices : [])) {
        for (const event of voice.events) {
          eventById.set(event.id, event)
        }
      }
    }
  }
  const barLineXs = layout.syms
    .filter((symbol) => symbol.staff >= 0 && rd.tok.has(symbol.i) && fam(clsOf(rd, symbol.i)) === 'barLine')
    .map((symbol) => ({ staff: symbol.staff, x: symbol.cx }))
  const notes = placed.events.filter((placedEvent) => {
    const event = eventById.get(placedEvent.id)
    return event && event.kind === 'note' && !event.grace
  })
  const pairs = []
  const taken = new Set()
  for (const upper of notes) {
    const upperPart = placed.staveOfStaff.get(upper.staff)
    const lowerStaff = upper.staff + 1
    const lowerPart = placed.staveOfStaff.get(lowerStaff)
    if (!upperPart || !lowerPart || upperPart.part !== lowerPart.part || taken.has(upper.id)) {
      continue
    }
    const above = layout.staves[upper.staff]
    const below = layout.staves[lowerStaff]
    if (!above || !below || above.system !== below.system) {
      continue
    }
    const sp = layout.sp
    const lower = notes
      .filter((other) => other.staff === lowerStaff && other.measure === upper.measure && !taken.has(other.id) && Math.abs(other.x - upper.x) <= SAME_PLACE * sp)
      .sort((one, other) => Math.abs(one.x - upper.x) - Math.abs(other.x - upper.x))[0]
    if (!lower || !sameTime(eventById.get(upper.id), eventById.get(lower.id))) {
      continue
    }
    const middle = (upper.x + lower.x) / 2
    const nearBarLine = (x) => barLineXs.some((barLine) => (barLine.staff === upper.staff || barLine.staff === lowerStaff) && Math.abs(barLine.x - x) <= BAR_LINE_CLEARANCE * sp)
    if (crossesGap(image, middle, above.y1, below.y0, sp, nearBarLine)) {
      pairs.push({ upper: upper.id, lower: lower.id })
      taken.add(upper.id)
      taken.add(lower.id)
    }
  }
  return pairs
}

// the same onset when both were decoded; the same written value
function sameTime (one, other) {
  if (one.onset !== null && other.onset !== null && one.onset !== other.onset) {
    return false
  }
  return one.type === other.type && one.dots === other.dots
}

function crossesGap (image, x, top, bottom, sp, nearBarLine) {
  const from = Math.ceil(top + sp * 0.3)
  const to = Math.floor(bottom - sp * 0.3)
  if (to - from < sp * 1.5) {
    return false
  }
  const left = Math.max(1, Math.round(x - STEM_REACH * sp))
  const right = Math.min(image.width - 2, Math.round(x + STEM_REACH * sp))
  for (let column = left; column <= right; column++) {
    if (nearBarLine(column)) {
      continue
    }
    let dark = 0
    for (let row = from; row <= to; row++) {
      const at = row * image.width + column
      if (Math.min(image.data[at - 1], image.data[at], image.data[at + 1]) < INK) {
        dark++
      }
    }
    if (dark / (to - from + 1) >= COVERED) {
      return true
    }
  }
  return false
}
