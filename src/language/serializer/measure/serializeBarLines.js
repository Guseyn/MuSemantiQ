'use strict'

/**
 * A measure's bar lines and the marks that sit on them: how it opens and
 * closes, its repeat signs and a fermata on its last bar line.
 *
 * They come first among a measure's commands, and not for looks: the parser
 * will not take `ends with …` after a connection, an instrument title or even a
 * time signature has been named.
 */

const BAR_LINE_WORDS = {
  barLine: 'barline',
  doubleBarLine: 'double barline',
  boldDoubleBarLine: 'double bold barline',
  dottedBarLine: 'dotted barline'
}

const OPENING_BAR_LINE_WORDS = {
  startBarLine: 'barline',
  startBoldDoubleBarLine: 'double bold barline'
}

export default function serializeBarLines (measure) {
  const lines = []
  if (measure.openingBarLineName) {
    lines.push(`starts with ${OPENING_BAR_LINE_WORDS[measure.openingBarLineName] || measure.openingBarLineName}`)
  }
  if (measure.withoutStartBarLine) {
    lines.push('without start barline')
  }
  // A plain bar line is what a measure ends with when nothing is said.
  if (measure.closingBarLineName && measure.closingBarLineName !== 'barLine') {
    lines.push(`ends with ${BAR_LINE_WORDS[measure.closingBarLineName] || measure.closingBarLineName}`)
  }
  if (measure.repeatDotsMarkAtTheStart) {
    lines.push('with repeat sign at the start')
  }
  if (measure.repeatDotsMarkAtTheEnd) {
    lines.push('with repeat sign at the end')
  }
  if (measure.endsWithFermata) {
    lines.push('ends with fermata')
  }
  return lines
}
