'use strict'

/**
 * A slur.
 *
 * A slur is a curve before it is a span, so it takes its own shaping: how far
 * it bends, whether it doubles back, and where each end lands. Its placement
 * goes on the head only when the range fits on that line; with its ends on
 * lines of their own, each end states its own side.
 */

import writeCommand from '#msq/language/serializer/spans/writeCommand.js'
import serializeSpanPlacement from '#msq/language/serializer/spans/serializeSpanPlacement.js'
import serializeCorrection from '#msq/language/serializer/common/serializeCorrection.js'

const RIGHT_PLACEMENT_WORDS = {
  noteBody: 'with right point attached to note body',
  middleStem: 'with right point attached to middle of stem'
}

export default function serializeSlurSpan ({ params }, scope, range) {
  const shaping = []
  if (params.sShape) {
    shaping.push('with s-shape')
  }
  if (params.roundCoefficientFactor) {
    shaping.push(`with roundness ${params.roundCoefficientFactor}`)
  }
  const left = serializeCorrection(params.leftYCorrection)
  if (left) {
    shaping.push(`with left point ${left}`)
  }
  const right = serializeCorrection(params.rightYCorrection)
  if (right) {
    shaping.push(`with right point ${right}`)
  }
  if (RIGHT_PLACEMENT_WORDS[params.rightPlacement]) {
    shaping.push(RIGHT_PLACEMENT_WORDS[params.rightPlacement])
  }
  const fitsOnOneLine = range.length === 1
  const head = fitsOnOneLine ? [ 'slur', serializeSpanPlacement(params) ].filter(Boolean).join(' ') : 'slur'
  return writeCommand(head, scope, range, fitsOnOneLine ? shaping : [ shaping.join(' ') ])
}
