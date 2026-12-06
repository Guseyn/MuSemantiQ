'use strict'

/**
 * The event nearest to a horizontal position, among `events`; or null when
 * there are none.
 */
export default function findNearestEvent (events, x) {
  let nearest = null
  for (const event of events) {
    if (nearest === null || Math.abs(event.x - x) < Math.abs(nearest.x - x)) {
      nearest = event
    }
  }
  return nearest
}
