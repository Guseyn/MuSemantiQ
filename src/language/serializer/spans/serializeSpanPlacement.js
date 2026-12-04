'use strict'

/**
 * Where a span is drawn, as the language words it: against the stave when it
 * says so, otherwise its plain direction.
 */
export default function serializeSpanPlacement (params) {
  if (params.aboveBelowOverUnderStaveLines && params.direction) {
    return params.direction === 'up' ? 'above stave' : 'below stave'
  }
  return params.direction || ''
}
