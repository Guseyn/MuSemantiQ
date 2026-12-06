'use strict'

/**
 * A stave's clef as its command: `mezzoSoprano` is one word in the schema and
 * two in the source.
 */
export default function serializeClef (clef) {
  return `${clef.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()} clef`
}
