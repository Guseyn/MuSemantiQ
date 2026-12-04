'use strict'

/**
 * Where one end of a span lands, with the measure and stave it names for
 * itself. Under a scope that already names the measure, the end need not
 * repeat it.
 */
export default function serializeEndpointPosition (occurrence, kind, inOneMeasure = false) {
  const words = [ `unit ${occurrence.unitIndex + 1}` ]
  if (inOneMeasure) {
    return words[0]
  }
  if (kind.endpointCoordinates.measure) {
    words.push(`in measure ${occurrence.measureOnLineIndex + 1}`)
  }
  if (kind.endpointCoordinates.stave) {
    words.push(`on stave ${occurrence.staveIndex + 1}`)
  }
  return words.join(' ')
}
