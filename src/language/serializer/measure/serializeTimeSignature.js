'use strict'

/**
 * A measure's time signature, or nothing when it has none or when it is a copy
 * of a `for each line` one.
 *
 * Common time is c in 4:4; cut common time, the crossed c, is the same in 2:2.
 */

import isForEachLineCopy from '#msq/language/serializer/measure/isForEachLineCopy.js'
import serializeForEachLineScope from '#msq/language/serializer/measure/serializeForEachLineScope.js'

export default function serializeTimeSignature (measure, writtenForEachLineIds) {
  const params = measure.timeSignatureParams
  if (!params || isForEachLineCopy(writtenForEachLineIds, 'timeSignature', params.forEachLineId)) {
    return []
  }
  const { cMode, crossed, numerator, denominator } = params
  const isCut = crossed || `${numerator}` === '2'
  const value = cMode ? (isCut ? 'crossed c' : 'c') : `${numerator}:${denominator}`
  return [ `time signature is ${value}${serializeForEachLineScope(params.forEachLineId)}` ]
}
