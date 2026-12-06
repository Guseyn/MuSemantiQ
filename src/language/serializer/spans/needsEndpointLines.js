'use strict'

/**
 * Whether a span has to be written one end per line rather than as one clause.
 *
 * Ends in different measures or on different staves have to name them, a
 * hairpin's opening and closing dynamics are said on its ends, and so is
 * everything about a slur that passes through units or whose end has a side
 * of its own: only an end on its own line can carry its side.
 */
export default function needsEndpointLines (span, kind, inOneMeasure) {
  if (!inOneMeasure) {
    return true
  }
  if (span.params.valueBefore || span.params.valueAfter) {
    return true
  }
  return Boolean(kind.goesThrough) && (span.through.length > 0 || Boolean(span.endParams.direction))
}
