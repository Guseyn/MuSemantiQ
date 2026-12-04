'use strict'

/**
 * A command that applies beyond its own measure says so: ` for each line`, or
 * nothing for one that does not.
 */
export default function serializeForEachLineScope (forEachLineId) {
  return forEachLineId === undefined ? '' : ' for each line'
}
