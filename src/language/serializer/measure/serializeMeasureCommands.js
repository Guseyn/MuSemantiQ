'use strict'

/**
 * The commands that belong to a measure rather than to any note in it, in the
 * order the parser accepts them: bar lines first, then the settings, the tempo,
 * what stands in for the music, and the navigation marks.
 *
 * `writtenForEachLineIds` and `carriedKeySignatureName` let the settings the
 * parser would copy onto the measure by itself be left out (see
 * `isForEachLineCopy.js` and `serializeKeySignature.js`).
 */

import serializeBarLines from '#msq/language/serializer/measure/serializeBarLines.js'
import serializeTimeSignature from '#msq/language/serializer/measure/serializeTimeSignature.js'
import serializeKeySignature from '#msq/language/serializer/measure/serializeKeySignature.js'
import serializeConnections from '#msq/language/serializer/measure/serializeConnections.js'
import serializeInstrumentTitles from '#msq/language/serializer/measure/serializeInstrumentTitles.js'
import serializeTempoMark from '#msq/language/serializer/measure/serializeTempoMark.js'
import serializeMeasureRests from '#msq/language/serializer/measure/serializeMeasureRests.js'
import serializeNavigationMarks from '#msq/language/serializer/measure/serializeNavigationMarks.js'

export default function serializeMeasureCommands (measure, writtenForEachLineIds, carriedKeySignatureName) {
  return [
    ...serializeBarLines(measure),
    ...serializeTimeSignature(measure, writtenForEachLineIds),
    ...serializeKeySignature(measure, writtenForEachLineIds, carriedKeySignatureName),
    ...serializeConnections(measure, writtenForEachLineIds),
    ...serializeInstrumentTitles(measure, writtenForEachLineIds),
    ...(measure.tempoMark ? [ serializeTempoMark(measure.tempoMark) ] : []),
    ...serializeMeasureRests(measure),
    ...serializeNavigationMarks(measure)
  ]
}
