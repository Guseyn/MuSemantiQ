'use strict'

/**
 * Every unit of the page that carries a mark in `field`, grouped by the key of
 * the mark, as spans in the order of their keys.
 *
 * Each span keeps its occurrences in page order — measure, stave, voice, unit —
 * with the position of each and the mark as that unit holds it.
 */

import splitAtLineBreaks from '#msq/language/serializer/spans/splitAtLineBreaks.js'
import describeSpan from '#msq/language/serializer/spans/describeSpan.js'
import compareKeys from '#msq/language/serializer/spans/compareKeys.js'

export default function collectSpans (measures, locations, field) {
  const spans = new Map()
  measures.forEach((measure, measureIndex) => {
    (measure.stavesParams || []).forEach((stave, staveIndex) => {
      ((stave && stave.voicesParams) || []).forEach((units, voiceIndex) => {
        (units || []).forEach((unit, unitIndex) => {
          const marks = unit[field]
          if (!marks) {
            return
          }
          for (const mark of Array.isArray(marks) ? marks : [ marks ]) {
            const key = mark.key || mark.refId || field
            if (!spans.has(key)) {
              spans.set(key, { key, occurrences: [] })
            }
            spans.get(key).occurrences.push({
              ...locations[measureIndex],
              measureIndex,
              staveIndex,
              voiceIndex,
              unitIndex,
              mark
            })
          }
        })
      })
    })
  })
  return [ ...spans.values() ]
    .flatMap((span) => splitAtLineBreaks(span, measures, locations))
    .map((span) => describeSpan(span, field))
    .sort((one, other) => compareKeys(one.key, other.key))
}
