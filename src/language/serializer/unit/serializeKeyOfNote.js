'use strict'

/**
 * An accidental as it is written beside its own note in a chord, or nothing
 * for a note without one.
 *
 * It drops the `with … key` wrapping, but a text label keeps its own form.
 */

import KEY_WORDS from '#msq/language/serializer/unit/keyWords.js'
import serializeKey from '#msq/language/serializer/unit/serializeKey.js'

export default function serializeKeyOfNote (key) {
  if (!key) {
    return ''
  }
  return key.keyType === 'noteLetter'
    ? ` ${serializeKey(key)}`
    : ` ${KEY_WORDS[key.keyType] || key.keyType}`
}
