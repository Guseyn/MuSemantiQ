'use strict'

/**
 * A reading of version 1 (see `readingShape.md`) from upstream's decoded page.
 *
 * `tap` is the page as MusicOCR's writer has it just before MusicXML, in the
 * plain JSON form `tools/omr/dump-musicocr-tap.mjs` writes: fractions as
 * strings, voices as arrays, every event with an `id`. The live reader is put in
 * that same form before it comes here, so this one function serves both, and
 * the upstream dumps in `test/omr-tests/upstream/` test it.
 *
 * `source` and `models` are copied into the reading as they are given.
 */

import createStave from '#msq/omr/reading/createStave.js'
import createDirections from '#msq/omr/reading/createDirections.js'
import createSpans from '#msq/omr/reading/createSpans.js'
import undoOctaveShifts from '#msq/omr/reading/undoOctaveShifts.js'

export default function createReading (tap, { source = null, models = null } = {}) {
  const eventOfUpstreamId = new Map()
  const noteOfUpstreamId = new Map()
  const postKindsOfEvent = new Map()
  const staffOfEvent = new Map()
  const eventById = new Map()
  const eventsOfStaff = new Map()

  const registerEvent = (event, members, staff) => {
    eventById.set(event.id, event)
    staffOfEvent.set(event, staff)
    postKindsOfEvent.set(event, members.flatMap((member) => (member.post || []).map(([ kind ]) => kind)))
    members.forEach((member, index) => {
      eventOfUpstreamId.set(member.id, event)
      if (event.notes[index]) {
        noteOfUpstreamId.set(member.id, event.notes[index])
      }
    })
    if (event.kind !== 'gap' && !event.copied) {
      if (!eventsOfStaff.has(staff)) {
        eventsOfStaff.set(staff, [])
      }
      eventsOfStaff.get(staff).push(event)
    }
  }

  const measureCount = Math.max(0, ...tap.measures.map((measures) => measures.length))
  const measures = []
  for (let measureIndex = 0; measureIndex < measureCount; measureIndex++) {
    const staves = []
    const upstreamStaves = []
    tap.parts.forEach((part, partIndex) => {
      const upstreamMeasure = (tap.measures[partIndex] || [])[measureIndex]
      part.staves.forEach((_, staveInPart) => {
        const upstream = upstreamMeasure ? upstreamMeasure.staves[staveInPart] : null
        upstreamStaves.push(upstream)
        staves.push(upstream ? createStave(upstream, partIndex, staveInPart, registerEvent) : null)
      })
    })
    const present = upstreamStaves.find(Boolean)
    measures.push({
      system: present ? present.system : (measures.length > 0 ? measures[measures.length - 1].system : 0),
      length: tap.measureLengths[measureIndex] || null,
      staves,
      upstreamStaves
    })
  }

  // Events in page order on each staff: systems run top to bottom, x left to right.
  for (const events of eventsOfStaff.values()) {
    events.sort((one, other) => one.x - other.x)
  }

  for (const measure of measures) {
    measure.staves.forEach((stave, index) => {
      if (stave) {
        stave.directions = createDirections(measure.upstreamStaves[index], stave)
      }
    })
    delete measure.upstreamStaves
  }

  const spans = createSpans(tap, { eventOfUpstreamId, noteOfUpstreamId, eventsOfStaff, postKindsOfEvent })
  undoOctaveShifts(spans, eventsOfStaff, staffOfEvent, eventById)

  const systems = []
  measures.forEach((measure, index) => {
    const last = systems[systems.length - 1]
    if (last && last.system === measure.system) {
      last.measureCount += 1
    } else {
      systems.push({ system: measure.system, firstMeasure: index, measureCount: 1 })
    }
  })

  return {
    readingVersion: 1,
    source,
    models,
    parts: tap.parts.map((part) => ({ staveCount: part.staves.length })),
    groups: (tap.groups || []).map(({ first, last, symbol }) => ({ firstPart: first, lastPart: last, symbol })),
    systems: systems.map(({ firstMeasure, measureCount }) => ({ firstMeasure, measureCount })),
    measures,
    spans
  }
}
