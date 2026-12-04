'use strict'

/**
 * How a chord is rolled: with an arrow, into the chord below it, or plainly.
 */
export default function serializeArpeggio (arpeggiated) {
  if (arpeggiated.arrow) {
    return `is arpeggiated with arrow ${arpeggiated.arrow}`
  }
  if (arpeggiated.isConnectedWithNextChord) {
    return 'is arpeggiated with chord below'
  }
  return 'is arpeggiated'
}
