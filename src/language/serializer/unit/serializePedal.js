'use strict'

/**
 * A pedal mark, which is written on the unit it lands on rather than as a span:
 * one command opens it, another releases it, and a retake is its own word.
 */

import serializeCorrection from '#msq/language/serializer/common/serializeCorrection.js'

export default function serializePedal (pedal) {
  const parts = []
  const text = pedal.textValue && pedal.textValue !== 'Ped.'
    ? ` "${pedal.textValue}"`
    : ''

  const correction = serializeCorrection(pedal.yCorrection)

  if (pedal.variablePeak) {
    parts.push(`with variable peak${text}`)
  } else if (pedal.tillEndOfMeasure) {
    /*
      A pedal that runs on past the bar line is released `after measure` rather
      than `at the end of measure`: the first carries the line over, the second
      stops it where the measure does.
    */
    parts.push('with release after measure')
  } else if (pedal.release || pedal.withBracketClosure) {
    parts.push(pedal.withBrackets ? 'with release bracket' : 'with release')
  } else if (pedal.start) {
    /*
      Only `opens with bracket` takes the pedal's text away. A pedal that keeps
      its `Ped.` can still gain brackets from the peaks and releases after it,
      which mark its start as they go, so the brackets alone do not say which
      was written.
    */
    parts.push(pedal.withBrackets && pedal.textValue === undefined
      ? 'with pedal opens with bracket'
      : `with pedal${text}${correction ? ` ${correction}` : ''}`)
  }

  if (pedal.beforeUnit) {
    parts.push('before')
  }
  if (pedal.afterUnit) {
    parts.push('after')
  }
  if (pedal.atEndOfMeasure && !pedal.tillEndOfMeasure) {
    parts.push('at the end of measure')
  }
  if (typeof pedal.underStaveIndex === 'number') {
    parts.push(`under stave ${pedal.underStaveIndex + 1}`)
  }
  return parts
}
