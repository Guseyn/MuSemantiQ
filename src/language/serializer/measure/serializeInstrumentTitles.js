'use strict'

/**
 * The instrument titles set against a measure's staves, except copies of `for
 * each line` ones. A title spanning staves is centred between them rather than
 * set against one.
 */

import isForEachLineCopy from '#msq/language/serializer/measure/isForEachLineCopy.js'
import serializeForEachLineScope from '#msq/language/serializer/measure/serializeForEachLineScope.js'

export default function serializeInstrumentTitles (measure, writtenForEachLineIds) {
  return (measure.instrumentTitlesParams || [])
    .filter((title) => !isForEachLineCopy(writtenForEachLineIds, 'instrumentTitle', title.forEachLineId))
    .map((title) => {
      const start = (title.staveStartNumber ?? title.staveNumber ?? 0) + 1
      const end = (title.staveEndNumber ?? title.staveStartNumber ?? title.staveNumber ?? 0) + 1
      return (end > start
        ? `instrument "${title.value}" between stave ${start} and stave ${end}`
        : `instrument title is "${title.value}" for stave ${start}`) +
        serializeForEachLineScope(title.forEachLineId)
    })
}
