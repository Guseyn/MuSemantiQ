'use strict'

/**
 * One end of a span, or a unit it passes through, on a line of its own:
 *
 *   starts with "p" at unit 1 in measure 2
 *   finishes below unit 3 in measure 2 on stave 1
 *   goes through above unit 2 in measure 2 on stave 1
 *
 * A slur's ends say which side they are on, and with a side named `at` is left
 * out. `beyond` is `before` or `after` for an end that sits just outside its
 * unit; `dynamic` is the text a hairpin opens or closes with.
 */

import serializeEndpointPosition from '#msq/language/serializer/spans/serializeEndpointPosition.js'

const SIDE_WORDS = { up: 'above', down: 'below' }

export default function serializeEndpoint (verb, occurrence, kind, inOneMeasure, beyond, dynamic) {
  const side = kind.goesThrough ? SIDE_WORDS[occurrence.mark.direction] : undefined
  const preposition = beyond || (side ? '' : (verb === 'goes through' ? '' : 'at'))
  return [
    verb,
    dynamic ? `with "${dynamic}"` : '',
    preposition,
    side,
    serializeEndpointPosition(occurrence, kind, inOneMeasure)
  ].filter(Boolean).join(' ')
}
