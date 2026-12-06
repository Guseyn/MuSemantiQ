'use strict'

/**
 * Treble clefs with an 8 or a 15 printed above or below them, which the
 * detector read as plain treble clefs, or as the wrong one of the two: the
 * numeral is small, and some fonts (Bravura, which MSQ draws with) set it
 * touching the clef, so there is no gap to tell it by.
 *
 * Its height tells it instead. A plain treble clef reaches about 1.9 staff
 * spaces above the stave and 1.8 below; with a numeral it reaches farther
 * (`REACH`). The part past a plain clef's reach is the numeral, and its width
 * says which: about 0.6 staff spaces for an 8, over 0.9 for a 15 (`WIDE`).
 * The ink is followed from the outer line of the stave, row by row, in the
 * columns of the clef, until a row has none. The lines are found in a column
 * beside the clef, as a picture turned a little has them elsewhere there than
 * on average. What runs past a plain clef's reach is a numeral only when it is
 * no taller than `TALLEST` and no wider than `WIDEST`, and nothing is beside
 * the clef in its rows (`BESIDE`): text or a slur running into the clef goes on
 * past it.
 *
 * Each such clef's class is changed before the music is decoded, and so is
 * the clef its measure was read with, so the notes after it are read in its
 * octave: `rd.tok` changes in place. Returns how many
 * clefs were changed.
 *
 * Only on a page with a staff space of `SMALLEST_SPACE` pixels or more. Not
 * part of MusicOCR's reader: added for MSQ. A page whose clefs reach no
 * farther than plain ones, or a smaller page, is read exactly as MusicOCR
 * reads it.
 */

import clsOf from '#msq/omr/reader/clsOf.js'
import real from '#msq/omr/reader/real.js'

const INK = 128
const TREBLE = new Set([ 'clef_G2', 'clef_G2_8a', 'clef_G2_8b', 'clef_G2_15a', 'clef_G2_15b' ])
// how far a clef with a numeral reaches past the stave, at least, in staff
// spaces: above, and below
const REACH = { above: 2.15, below: 2.1 }
// how far a plain treble clef reaches, at most: the rows past it are the numeral
const PLAIN = { above: 2, below: 2 }
// how wide a 15 is, at least, in staff spaces, and a numeral at most
const WIDE = 0.8
const WIDEST = 1.4
// how tall a numeral is, at most, in staff spaces
const TALLEST = 1.6
// how far beside the clef nothing else may be, in the numeral's rows, in
// staff spaces: text or a slur running into the clef runs on past it
const BESIDE = 0.6
// how far past the stave the ink is followed, at most, in staff spaces
const LOOK = 3.5
// how many pixels a staff space has, at least, for the check: with fewer, a
// plain clef and one with a numeral differ by a pixel or two, less than a
// photo blurs, and the numeral can't be read anyway
const SMALLEST_SPACE = 10

export default function findClefOctaves (rd, image) {
  const L = rd.layout
  let changed = 0
  for (const symbol of L.syms) {
    if (symbol.staff < 0 || !rd.tok.has(symbol.i) || !real(rd, symbol.i) || !TREBLE.has(clsOf(rd, symbol.i))) {
      continue
    }
    const staff = L.staves[symbol.staff]
    const sp = staff.sp
    if (sp < SMALLEST_SPACE) {
      continue
    }
    const left = Math.max(0, Math.round(symbol.box[0]))
    const right = Math.min(image.width - 1, Math.round(symbol.box[2]))
    const lines = linesBeside(image, staff, symbol.box, sp)
    if (!lines) {
      continue
    }
    const dark = (x, y) => x >= 0 && x < image.width && image.data[y * image.width + x] < INK
    const besideAt = (y) => {
      for (let step = 1; step <= BESIDE * sp; step++) {
        if (dark(left - step, y) || dark(right + step, y)) {
          return true
        }
      }
      return false
    }
    // the widest row of ink in the clef's columns, or -1 when there is none
    const widthAt = (y) => {
      let from = -1
      let to = -1
      for (let x = left; x <= right; x++) {
        if (dark(x, y)) {
          from = from < 0 ? x : from
          to = x
        }
      }
      return from < 0 ? -1 : to - from + 1
    }
    const past = (side) => {
      const edge = Math.round(side === 'above' ? lines[0] : lines[1])
      const step = side === 'above' ? -1 : 1
      let reach = 0
      let widest = 0
      let crowded = false
      for (let rows = 1; rows <= LOOK * sp; rows++) {
        const y = edge + step * rows
        const width = y >= 0 && y < image.height ? widthAt(y) : -1
        if (width < 0) {
          break
        }
        reach = rows
        if (rows > PLAIN[side] * sp) {
          widest = Math.max(widest, width)
          crowded = crowded || besideAt(y)
        }
      }
      if (reach < REACH[side] * sp || reach > (PLAIN[side] + TALLEST) * sp || widest > WIDEST * sp || crowded) {
        return null
      }
      return widest >= WIDE * sp ? '15' : '8'
    }
    const above = past('above')
    const below = past('below')
    if (Boolean(above) === Boolean(below)) {
      continue
    }
    const name = above ? `clef_G2_${above}a` : `clef_G2_${below}b`
    const old = clsOf(rd, symbol.i)
    if (name === old) {
      continue
    }
    rd.tok.get(symbol.i).cls.v = name
    // the measure's own reading of its clef, which a line starts with
    const bar = rd.tok.get(staff.bars?.[symbol.bar])
    if (bar && bar.clef && bar.clef.v === old.slice('clef_'.length)) {
      bar.clef.v = name.slice('clef_'.length)
    }
    changed++
  }
  return changed
}

// the top and bottom lines of the stave in a column just beside the clef, or
// null when it doesn't show five lines a staff space apart there: on a picture
// turned a little, the lines at the clef are not where the stave's are on
// average
function linesBeside (image, staff, box, sp) {
  for (const x of [ Math.round(box[2] + 0.3 * sp), Math.round(box[0] - 0.3 * sp) ]) {
    if (x < 0 || x >= image.width) {
      continue
    }
    const runs = []
    let start = -1
    const from = Math.max(0, Math.round(staff.y0 - 1.5 * sp))
    const to = Math.min(image.height - 1, Math.round(staff.y1 + 1.5 * sp))
    for (let y = from; y <= to + 1; y++) {
      const isDark = y <= to && image.data[y * image.width + x] < INK
      if (isDark && start < 0) {
        start = y
      } else if (!isDark && start >= 0) {
        runs.push((start + y - 1) / 2)
        start = -1
      }
    }
    const steps = runs.slice(1).map((y, index) => y - runs[index])
    if (runs.length === 5 && steps.every((step) => Math.abs(step - sp) <= 0.3 * sp)) {
      return [ runs[0], runs[4] ]
    }
  }
  return null
}
