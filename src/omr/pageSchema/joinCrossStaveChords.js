'use strict'

/**
 * Each chord printed across two staves (`reading.crossStaveChords`) made one
 * chord again, written on one of the staves, with the notes of the other
 * drawn there: `stave: 'next'` or `'prev'` on each of them, as MSQ writes
 * `c3 on next stave`. The chord stays in the time of the stave it is written
 * on; the other stave's half becomes a gap, so whatever comes after it there
 * keeps its place.
 *
 * It is written on the stave where it is all its voice has in the measure, so
 * the gap leaves nothing to fill on the other one; on the upper stave when
 * that does not decide.
 *
 * Changes the reading's events in place (the reading is the mapper's to
 * change). Returns a map from the id of each event that became a gap to the
 * id of the chord it went into, for the spans that start or end on it.
 */

export default function joinCrossStaveChords (reading) {
  const joined = new Map()
  const where = new Map()
  for (const measure of reading.measures) {
    for (const stave of measure.staves) {
      for (const voice of (stave ? stave.voices : [])) {
        for (const event of voice.events) {
          where.set(event.id, { event, voice })
        }
      }
    }
  }
  const aloneInVoice = ({ event, voice }) => voice.events.every((other) => other === event || other.kind === 'gap' || other.copied)
  for (const { upper, lower } of reading.crossStaveChords || []) {
    const above = where.get(upper)
    const below = where.get(lower)
    if (!above || !below || above.event.kind !== 'note' || below.event.kind !== 'note') {
      continue
    }
    const onUpper = aloneInVoice(below) || !aloneInVoice(above)
    const [ owner, other, side ] = onUpper ? [ above, below, 'next' ] : [ below, above, 'prev' ]
    const moved = other.event.notes.map((note) => ({ ...note, stave: side }))
    owner.event.notes = onUpper ? [ ...owner.event.notes, ...moved ] : [ ...moved, ...owner.event.notes ]
    owner.event.marks = [ ...new Set([ ...owner.event.marks, ...other.event.marks ]) ]
    // one stem for both: the one seen on the upper half, which reaches above
    // it or not, else the one seen on the lower half
    owner.event.stem = above.event.stem || below.event.stem || null
    Object.assign(other.event, { kind: 'gap', notes: [], beams: [], marks: [] })
    joined.set(other.event.id, owner.event.id)
  }
  return joined
}
