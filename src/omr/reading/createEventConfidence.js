'use strict'

/**
 * How sure the evidence model is of an event, from its readings of the event's
 * first note or rest (see `readingShape.md`, Confidence).
 *
 * `duration` combines the dots and the tuplet: either can make the value wrong.
 * A tuplet ratio the reader could not name is no confidence at all.
 */
export default function createEventConfidence (upstream, tuplet) {
  if (!upstream) {
    return null
  }
  const probability = (head) => head && typeof head.p === 'number' ? head.p : 1
  return {
    presence: upstream.real,
    symbol: probability(upstream.cls),
    duration: tuplet === 'other' ? 0 : probability(upstream.dots) * probability(upstream.tup),
    voice: probability(upstream.voice),
    onset: typeof upstream.onsetP === 'number' ? upstream.onsetP : null
  }
}
