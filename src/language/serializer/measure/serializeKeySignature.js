'use strict'

/**
 * A measure's key signature, or nothing when it has none or when the parser
 * would put it there by itself.
 *
 * The parser puts it there in two cases. One is a copy of a `for each line`
 * key signature. The other is a key changed in the middle of a line, on a unit:
 * it carries on, and the parser starts every later line in that key under a
 * new id that no command made. `carriedKeySignatureName` is the key a new line
 * starts in, so that such a key is recognised as carried; its id is recorded as
 * said, so that its later copies are recognised too.
 */

import isForEachLineCopy from '#msq/language/serializer/measure/isForEachLineCopy.js'
import serializeForEachLineScope from '#msq/language/serializer/measure/serializeForEachLineScope.js'

export default function serializeKeySignature (measure, writtenForEachLineIds, carriedKeySignatureName) {
  const forEachLineId = measure.keySignatureNameForEachLineId
  const isCarried = forEachLineId !== undefined && measure.keySignatureName === carriedKeySignatureName
  if (isCarried) {
    writtenForEachLineIds.add(`keySignature:${forEachLineId}`)
  }
  if (!measure.keySignatureName || isCarried || isForEachLineCopy(writtenForEachLineIds, 'keySignature', forEachLineId)) {
    return []
  }
  return [ `key signature is ${measure.keySignatureName.split('|')[0]}${serializeForEachLineScope(forEachLineId)}` ]
}
