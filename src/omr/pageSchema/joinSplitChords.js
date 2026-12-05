'use strict'

/**
 * Each chord with a second in it that the reader read as two notes one after
 * the other (`reading.splitChords`, found on the picture by
 * `findSplitChords`), made one again: the notes of the second event go into
 * the first, and the second is dropped, with the gaps the reader put between
 * them, so what comes after moves back by its time, which was never printed.
 *
 * Changes the reading in place (the mapper's own copy) and returns how many
 * chords were joined.
 */

export default function joinSplitChords (reading) {
  const seconds = new Map((reading.splitChords || []).map(([ first, second ]) => [ second, first ]))
  if (seconds.size === 0) {
    return 0
  }
  let joined = 0
  for (const measure of reading.measures) {
    for (const stave of measure.staves) {
      for (const voice of (stave ? stave.voices : [])) {
        const events = []
        for (const event of voice.events) {
          const first = seconds.has(event.id) ? events.find((one) => one.id === seconds.get(event.id)) : null
          if (first) {
            // the gaps between them were the reader's, to fit the second one in
            while (events[events.length - 1] !== first) {
              events.pop()
            }
            const pitches = new Set(first.notes.map((note) => `${note.step}${note.octave}${note.alter}`))
            first.notes = [ ...first.notes, ...event.notes.filter((note) => !pitches.has(`${note.step}${note.octave}${note.alter}`)) ]
            first.marks = [ ...new Set([ ...first.marks, ...event.marks ]) ]
            joined++
            continue
          }
          events.push(event)
        }
        voice.events = events
      }
    }
  }
  return joined
}
