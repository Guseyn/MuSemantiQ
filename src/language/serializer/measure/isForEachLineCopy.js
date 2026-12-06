'use strict'

/**
 * Whether a setting of some `kind` is a copy the parser made of a `for each
 * line` command, rather than the command itself.
 *
 * A setting made `for each line` is copied by the parser onto the first measure
 * of every later line, under the id of the command that made it. Only the
 * measure where an id first appears says it; the copies are left to the parser,
 * since writing them out again would make each one a new setting.
 * `writtenForEachLineIds` remembers the ids already said on the page, and the
 * first time an id is asked about, it is recorded there. A setting without an
 * id is never a copy.
 */
export default function isForEachLineCopy (writtenForEachLineIds, kind, forEachLineId) {
  if (forEachLineId === undefined) {
    return false
  }
  const id = `${kind}:${forEachLineId}`
  if (writtenForEachLineIds.has(id)) {
    return true
  }
  writtenForEachLineIds.add(id)
  return false
}
