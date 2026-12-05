'use strict'

/**
 * A stave's directions: the dynamics and mid-measure clefs upstream keeps by
 * their x position, and the segno and coda it keeps on the event they were
 * nearest to. Each is attached to an event of the same stave, so the mapper
 * never deals in pixels.
 *
 * A dynamic goes on the event nearest to it, wherever it is printed: under a
 * note, between two, or far from any. An event holds one dynamic, so when two
 * are nearest the same event, the second, left to right, goes on the nearest
 * event that has none yet. A clef, or a key signature, goes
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
  const withDynamic = new Set()
  // the dynamics left to right, before the clefs and keys, which keep their order
  const dirs = [
    ...(upstream.dirs || []).filter((dir) => dir[1] === 'dyn').sort((one, other) => one[0] - other[0]),
    ...(upstream.dirs || []).filter((dir) => dir[1] !== 'dyn')
  ]
  for (const [ x, kind, value, below ] of dirs) {
    if (kind === 'dyn') {
      const event = findNearestEvent(events.filter((one) => !withDynamic.has(one.id)), x) || findNearestEvent(events, x)
      if (event) {
        withDynamic.add(event.id)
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
