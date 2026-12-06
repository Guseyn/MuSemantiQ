'use strict'

/**
 * Everything that runs from one event to another on the page, as spans of the
 * reading.
 *
 * - Ties and slurs are upstream's `drawn` list: a tie joins two notes, a slur
 *   two events (the events the notes it joins belong to).
 * - A hairpin is a start and a stop in a staff's directions, by x. It runs from
 *   the first event at or after its start to the last one at or before its
 *   stop, on the same staff of the same system, so across bar lines too.
 * - Octave signs and pedals are marked on their first and last event.
 *
 * `context` gives the reading's event and note for every upstream event id, and
 * every staff's events in page order.
 */

export default function createSpans (tap, context) {
  const { eventOfUpstreamId, noteOfUpstreamId, eventsOfStaff } = context
  const spans = []
  for (const { kind, from, to } of tap.spans || []) {
    if (kind === 'tie' && noteOfUpstreamId.has(from) && noteOfUpstreamId.has(to)) {
      spans.push({ kind: 'tie', from: noteOfUpstreamId.get(from).id, to: noteOfUpstreamId.get(to).id })
    } else if (kind === 'slur' && eventOfUpstreamId.has(from) && eventOfUpstreamId.has(to)) {
      const start = eventOfUpstreamId.get(from)
      const end = eventOfUpstreamId.get(to)
      if (start !== end) {
        spans.push({ kind: 'slur', from: start.id, to: end.id })
      }
    }
  }

  for (const measures of tap.measures) {
    for (const measure of measures) {
      for (const upstream of measure.staves) {
        if (!upstream) {
          continue
        }
        const onStaff = eventsOfStaff.get(upstream.staff) || []
        let open = null
        for (const [ x, kind, type, below ] of upstream.dirs || []) {
          if (kind !== 'wedge') {
            continue
          }
          if (type !== 'stop') {
            open = { x, type, below: Boolean(below) }
            continue
          }
          if (open) {
            const start = onStaff.find((event) => event.x >= open.x - 1) || onStaff[onStaff.length - 1]
            const before = onStaff.filter((event) => event.x <= x)
            const end = before[before.length - 1] || start
            if (start && end) {
              spans.push({ kind: 'hairpin', type: open.type, below: open.below, from: start.id, to: end.id })
            }
            open = null
          }
        }
        for (const voice of upstream.voices) {
          for (const event of voice.events) {
            for (const [ kind, value, lowers ] of event.pre || []) {
              if (kind === 'octave') {
                const size = value[1]
                const end = findMarkedEnd(onStaff, eventOfUpstreamId.get(event.id), 'octave', context)
                spans.push({
                  kind: 'octave',
                  size,
                  direction: lowers ? 'down' : 'up',
                  from: eventOfUpstreamId.get(event.id).id,
                  to: end.id
                })
              } else if (kind === 'pedal') {
                const end = findMarkedEnd(onStaff, eventOfUpstreamId.get(event.id), 'pedal', context)
                spans.push({ kind: 'pedal', from: eventOfUpstreamId.get(event.id).id, to: end.id })
              }
            }
          }
        }
      }
    }
  }
  return spans
}

/*
  The event that closes an octave sign or a pedal opened on `start`: the first
  one after it on the same staff whose upstream event carries the matching
  `post` mark; `start` itself when the mark opens and closes on one event.
*/
function findMarkedEnd (onStaff, start, kind, { postKindsOfEvent }) {
  const from = onStaff.indexOf(start)
  for (let index = from; index < onStaff.length; index++) {
    if ((postKindsOfEvent.get(onStaff[index]) || []).includes(kind)) {
      return onStaff[index]
    }
  }
  return start
}
