'use strict'

/**
 * One entry of `keysParams`, as the words that put it beside a note.
 *
 * Most are accidentals, but the column can also hold a plain label — a fingering
 * number, a string number — which the language writes as text set beside the
 * note rather than as a key.
 */

import KEY_WORDS from '#msq/language/serializer/unit/keyWords.js'

export default function serializeKey (key) {
  if (key.keyType === 'noteLetter') {
    return `with text "${key.textValue}" beside`
  }
  const word = KEY_WORDS[key.keyType] || key.keyType
  const parenthesised = key.withParentheses ? ' with parentheses' : ''
  return `with ${word} key${parenthesised}`
}
