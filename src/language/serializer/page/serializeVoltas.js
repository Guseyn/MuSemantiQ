'use strict'

/**
 * Voltas, written once each for the page rather than on every measure they
 * cover, after all of the music.
 *
 * A volta is found by its key on the measures it touches: the first is where it
 * opens and the last where it closes. Measures are numbered within their page
 * line, as the language counts them, so on a page of several lines the command
 * names its line too.
 *
 * A bracket can also hang past the measures it names — opening before the
 * first and closing after the last — which is what `startsBefore` and
 * `finishesAfter` record, and what `starts before` and `finishes after` say
 * back.
 */

import locateMeasuresOnLines from '#msq/language/serializer/common/locateMeasuresOnLines.js'
import serializeCorrection from '#msq/language/serializer/common/serializeCorrection.js'

export default function serializeVoltas (measures) {
  const located = locateMeasuresOnLines(measures)
  const pageHasManyLines = located.some((one) => one.lineIndex > 0)
  const measureNumber = (index) => located[index].measureOnLineIndex + 1

  const voltas = new Map()
  measures.forEach((measure, measureIndex) => {
    const mark = measure.voltaMark
    if (!mark) {
      return
    }
    const key = mark.key || 'volta'
    if (!voltas.has(key)) {
      voltas.set(key, { first: measureIndex, last: measureIndex, mark })
    }
    voltas.get(key).last = measureIndex
  })

  const lines = []
  for (const { first, last, mark } of voltas.values()) {
    const endMark = measures[last].voltaMark
    const opens = mark.startsBefore
      ? `starts before measure ${measureNumber(first)}`
      : `from measure ${measureNumber(first)}`
    const closes = endMark.finishesAfter
      ? `and finishes after measure ${measureNumber(last)}`
      : `to measure ${measureNumber(last)}`
    lines.push('', [
      'volta',
      pageHasManyLines ? `in line ${located[first].lineIndex + 1}` : '',
      mark.value ? `with text "${mark.value}"` : 'bracket',
      opens,
      closes,
      serializeCorrection(mark.yCorrection)
    ].filter(Boolean).join(' '))
  }
  return lines
}
