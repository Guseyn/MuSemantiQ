'use strict'

/**
 * A vertical nudge, as the distance and the way it goes.
 *
 * The schema counts downwards — a negative correction lifts the mark — so the
 * sign becomes the word and the number is always written positive. No nudge
 * is written as nothing.
 */
export default function serializeCorrection (yCorrection) {
  if (typeof yCorrection !== 'number' || yCorrection === 0) {
    return ''
  }
  return `${Math.abs(yCorrection)} ${yCorrection < 0 ? 'up' : 'down'}`
}
