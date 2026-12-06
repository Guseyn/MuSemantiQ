'use strict'

/**
 * The command that sets each key, taken from a table the parser reads.
 *
 * Several spellings reach the same key — `bg colour` and `background color` both
 * mean `backgroundColor` — so the first one named wins and becomes the one the
 * serializer writes. Deriving it from the parser's own table is what keeps the
 * two from drifting apart.
 */
export default function createCommandForEachKey (table) {
  const commands = {}
  for (const [ command, key ] of Object.entries(table)) {
    if (!(key in commands)) {
      commands[key] = command
    }
  }
  return commands
}
