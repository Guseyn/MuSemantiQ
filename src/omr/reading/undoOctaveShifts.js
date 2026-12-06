'use strict'

/**
 * Put the notes under every octave sign back at their written pitch.
 *
 * Upstream moves the notes under an `8va` an octave up, so that its pitches are
 * the sounding ones; a reading keeps the written ones and the sign as a span
 * (see `readingShape.md`). The notes it moved are every note on the staff
 * between the sign's first and last event, in any voice, and these are moved
 * back.
 */
export default function undoOctaveShifts (spans, eventsOfStaff, staffOfEvent, eventById) {
  for (const span of spans) {
    if (span.kind !== 'octave') {
      continue
    }
    const first = eventById.get(span.from)
    const last = eventById.get(span.to)
    const shift = (span.direction === 'up' ? 1 : -1) * (span.size === 15 ? 2 : 1)
    const onStaff = eventsOfStaff.get(staffOfEvent.get(first)) || []
    const from = onStaff.indexOf(first)
    const to = onStaff.indexOf(last)
    for (const event of onStaff.slice(from, to + 1)) {
      for (const note of event.notes) {
        note.octave -= shift
      }
    }
  }
}
