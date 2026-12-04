'use strict'

/**
 * A span's two ends and the parameters that describe it.
 *
 * It starts at its first occurrence and finishes at the one marked `finish`,
 * or its last. The start states the span's own parameters, and whatever the end
 * repeats of them fills in what the start leaves out. A slur is the exception:
 * each of its ends, and each unit it is told to pass through, has a direction
 * of its own, which must not be mistaken for the slur's.
 *
 * A unit can hold both ends of a span that covers one unit, as two marks of the
 * same key.
 */

import withoutEndFlags from '#msq/language/serializer/spans/withoutEndFlags.js'

export default function describeSpan ({ key, occurrences }, field) {
  const start = occurrences[0]
  const end = occurrences.find((one, index) => index > 0 && one.mark.finish) ||
    occurrences[occurrences.length - 1]
  const params = field === 'slurMarks'
    ? { ...start.mark }
    : { ...withoutEndFlags(end.mark), ...start.mark }
  const through = occurrences.filter((one) => one !== start && one !== end)
  return { key, start, end, through, params, endParams: end.mark, occurrences: occurrences.length }
}
