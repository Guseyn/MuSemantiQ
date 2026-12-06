'use strict'

/**
 * The braces and brackets that join a measure's staves, except copies of `for
 * each line` ones.
 */

import isForEachLineCopy from '#msq/language/serializer/measure/isForEachLineCopy.js'
import serializeForEachLineScope from '#msq/language/serializer/measure/serializeForEachLineScope.js'

export default function serializeConnections (measure, writtenForEachLineIds) {
  return (measure.connectionsParams || [])
    .filter((connection) => !isForEachLineCopy(writtenForEachLineIds, 'connection', connection.forEachLineId))
    .map((connection) =>
      `${connection.name} from stave ${connection.staveStartNumber + 1}` +
      ` to stave ${connection.staveEndNumber + 1}${serializeForEachLineScope(connection.forEachLineId)}`
    )
}
