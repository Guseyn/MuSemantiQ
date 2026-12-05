'use strict'

/**
 * Where each event of a reading is on the page, for placing words by them:
 * `events`, `{ id, measure, stave, staff, x }` for every event that was
 * printed (not a gap or a copy), `stave` being its index in the reading's
 * measure and `staff` the index of its stave in the evidence model's layout,
 * which has the stave's height on the page; and `staveOfStaff`, the reading's
 * stave index and part of each layout stave.
 *
 * The reading has no geometry; the decoded page has the layout stave of every
 * measure's stave (`decoded.measures[part][measure].staves[staveInPart]`).
 */

export default function listPlacedEvents (reading, decoded) {
  const events = []
  const staveOfStaff = new Map()
  reading.measures.forEach((measure, measureIndex) => {
    let stave = 0
    decoded.parts.forEach((part, partIndex) => {
      part.staves.forEach((_, staveInPart) => {
        const upstream = ((decoded.measures[partIndex] || [])[measureIndex] || { staves: [] }).staves[staveInPart]
        const read = measure.staves[stave]
        if (upstream && read) {
          staveOfStaff.set(upstream.staff, { stave, part: partIndex })
          for (const voice of read.voices) {
            for (const event of voice.events) {
              if (event.kind !== 'gap' && !event.copied && typeof event.x === 'number') {
                events.push({ id: event.id, measure: measureIndex, stave, staff: upstream.staff, x: event.x })
              }
            }
          }
        }
        stave++
      })
    })
  })
  return { events, staveOfStaff }
}
