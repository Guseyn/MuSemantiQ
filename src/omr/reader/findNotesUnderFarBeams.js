'use strict'

/**
 * The notes of a beamed group that crosses to the other stave of a part: their
 * stems reach a beam printed over the other stave, too far for the detector to
 * see it with them, so it reads them by their heads alone, as quarters, and
 * the reader doesn't put them in the beam's group.
 *
 * Each note on the stave next to a beam's, farther from it than the reader
 * looks (`attach` looks 4.5 staff spaces away on a neighbouring stave), whose
 * stem runs on the picture, unbroken, from its head to the beam, is under the
 * beam. Its value is the number of beams by its stem: one an eighth, two a
 * sixteenth, and so on; its class is changed to that value before the rhythm is
 * decoded. Returns a map from each such note's symbol to the beam's, which
 * `attach` takes as under the beam, and changes `rd.tok` in place.
 *
 * Not part of MusicOCR's reader: added for MSQ. A page with no such group is
 * read exactly as MusicOCR reads it.
 */

import clsOf from '#msq/omr/reader/clsOf.js'
import real from '#msq/omr/reader/real.js'

// how dark a pixel of a stem or a beam is, at least (0 black, 255 white)
const INK = 128
// how much of the way from the head to the beam the stem covers, at least
const UNBROKEN = 0.95
// the reader's own reach to a neighbouring stave, in staff spaces
const NEAR = 4.5
// how far beside the stem the beams are counted, in staff spaces
const BESIDE = 0.6
// how thick a beam is, at least, in staff spaces; staff lines are thinner
const BEAM_THICKNESS = 0.25
// how far past the ends of the beam's box a stem can be, in staff spaces: the
// detector's box of a long slanted beam often stops short of its last stem
const BEAM_REACH = 1.5
const VALUE_OF_LEVELS = { 1: 'eighth', 2: '16th', 3: '32nd', 4: '64th' }
// a filled head: what the detector calls a note it sees no flag or beam on
const FILLED = new Set([ 'note_quarter', 'note_eighth', 'note_16th', 'note_32nd', 'note_64th' ])

export default function findNotesUnderFarBeams (rd, image) {
  const L = rd.layout
  const under = new Map()
  const symbols = L.syms.filter((symbol) => symbol.staff >= 0 && rd.tok.has(symbol.i) && real(rd, symbol.i))
  const beams = symbols.filter((symbol) => clsOf(rd, symbol.i) === 'beam')
  const dark = (x, y) => x >= 0 && y >= 0 && x < image.width && y < image.height && image.data[Math.round(y) * image.width + Math.round(x)] < INK
  for (const beam of beams) {
    const sp = L.staves[beam.staff].sp
    for (const note of symbols) {
      const staff = L.staves[note.staff]
      if (
        under.has(note.i) ||
        Math.abs(note.staff - beam.staff) !== 1 ||
        !staff || staff.system !== L.staves[beam.staff].system ||
        !FILLED.has(clsOf(rd, note.i)) ||
        Math.abs(note.cy - beam.cy) <= NEAR * sp
      ) {
        continue
      }
      const up = beam.cy < note.cy
      const edge = up ? note.box[2] : note.box[0]
      if (edge < beam.box[0] - BEAM_REACH * sp || edge > beam.box[2] + BEAM_REACH * sp) {
        continue
      }
      // the stem: a column by the head's edge, dark from the head to the beam
      const [ from, to ] = up ? [ beam.box[3], note.box[1] ] : [ note.box[3], beam.box[1] ]
      let stemX = null
      for (let x = Math.round(edge - 3); x <= Math.round(edge + 2) && stemX === null; x++) {
        let hits = 0
        for (let y = Math.ceil(from); y <= Math.floor(to); y++) {
          hits += dark(x, y) ? 1 : 0
        }
        if (to - from > 0 && hits / (Math.floor(to) - Math.ceil(from) + 1) >= UNBROKEN) {
          stemX = x
        }
      }
      if (stemX === null) {
        continue
      }
      // the beams beside the stem, on the side the beam goes on
      const side = stemX - beam.box[0] > beam.box[2] - stemX ? -1 : 1
      const levels = runsDown(dark, stemX + side * BESIDE * sp, beam.box[1] - sp * 0.5, beam.box[3] + sp * 0.5, BEAM_THICKNESS * sp)
      if (!VALUE_OF_LEVELS[levels]) {
        continue
      }
      rd.tok.get(note.i).cls.v = `note_${VALUE_OF_LEVELS[levels]}`
      under.set(note.i, beam.i)
    }
  }
  return under
}

// how many runs of ink, at least `thickness` tall, a column has between two heights
function runsDown (dark, x, top, bottom, thickness) {
  let runs = 0
  let length = 0
  for (let y = Math.ceil(top); y <= Math.floor(bottom) + 1; y++) {
    if (y <= Math.floor(bottom) && dark(x, y)) {
      length++
      continue
    }
    if (length >= thickness) {
      runs++
    }
    length = 0
  }
  return runs
}
