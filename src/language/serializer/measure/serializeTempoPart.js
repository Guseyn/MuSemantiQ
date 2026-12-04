'use strict'

/**
 * One part of a tempo text: plain text as it is, a note symbol as its word, and
 * a dotted one as its word followed by `dotted`.
 *
 * The two longest symbols are written as fractions: their names in words are
 * kept by the parser as plain text, not as symbols.
 */

const TEMPO_SYMBOL_WORDS = {
  whole: 'whole',
  half: 'half',
  quarter: 'quarter',
  eighth: 'eighth',
  sixteenth: 'sixteenth',
  thirtySecond: '1/32',
  sixtyFourth: '1/64'
}

export default function serializeTempoPart (part) {
  if (TEMPO_SYMBOL_WORDS[part]) {
    return TEMPO_SYMBOL_WORDS[part]
  }
  const dotted = /^(.+)Dotted$/.exec(part)
  if (dotted && TEMPO_SYMBOL_WORDS[dotted[1]]) {
    return `${TEMPO_SYMBOL_WORDS[dotted[1]]} dotted`
  }
  return part
}
