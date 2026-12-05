'use strict'

/**
 * A stave's directions: the dynamics and mid-measure clefs upstream keeps by
 * their x position, and the segno and coda it keeps on the event they were
 * nearest to. Each is attached to an event of the same stave, so the mapper
 * never deals in pixels.
 *
 * A dynamic goes on the event nearest to it. A clef, or a key signature, goes
 * before the first event to its right; one with nothing to its right is the clef the measure ends in,
 * which is `clefAtEnd`, and is left out here. Hairpins are spans, and are made
 * with the other spans.
 */

import findNearestEvent from '#msq/omr/reading/findNearestEvent.js'

export default function createDirections (upstream, stave) {
  const events = stave.voices
    .flatMap((voice) => voice.events)
    .filter((event) => event.kind !== 'gap' && !event.copied)
  const directions = []
  for (const [ x, kind, value, below ] of upstream.dirs || []) {
    if (kind === 'dyn') {
      const event = findNearestEvent(events, x)
      if (event) {
        directions.push({ kind: 'dynamic', value, below: Boolean(below), atEvent: event.id })
      }
    } else if (kind === 'clef' || kind === 'key') {
      const after = events.filter((event) => event.x > x).sort((one, other) => one.x - other.x)[0]
      if (after) {
        directions.push(kind === 'clef' ? { kind, clef: value, beforeEvent: after.id } : { kind, key: value, beforeEvent: after.id })
      }
    }
  }
  for (const voice of upstream.voices) {
    for (const event of voice.events) {
      for (const [ kind ] of event.pre || []) {
        if (kind === 'segno' || kind === 'coda') {
          directions.push({ kind, atEvent: event.id })
        }
      }
    }
  }
  return directions
}
