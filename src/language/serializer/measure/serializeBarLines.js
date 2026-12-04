'use strict'

/**
 * A measure's bar lines and the marks that sit on them: how it opens and
 * closes, its repeat signs and a fermata on its last bar line.
 *
 * They come first among a measure's commands, and not for looks: the parser
 * will not take `ends with …` after a connection, an instrument title or even a
 * time signature has been named.
 *
 * With `standalone`, they are written in the forms that can go anywhere in a
 * measure (`closing double barline`, `repeat sign at the end`, …), for a
 * measure whose first command has to be something else (see `serialize.js`).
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

export default function serializeBarLines (measure, { standalone = false } = {}) {
  const lines = []
  if (measure.openingBarLineName) {
    lines.push(`${standalone ? 'opening' : 'starts with'} ${OPENING_BAR_LINE_WORDS[measure.openingBarLineName] || measure.openingBarLineName}`)
  }
  if (measure.withoutStartBarLine) {
    lines.push(standalone ? 'no opening barline' : 'without start barline')
  }
  // A plain bar line is what a measure ends with when nothing is said.
  if (measure.closingBarLineName && measure.closingBarLineName !== 'barLine') {
    lines.push(`${standalone ? 'closing' : 'ends with'} ${BAR_LINE_WORDS[measure.closingBarLineName] || measure.closingBarLineName}`)
  }
  if (measure.repeatDotsMarkAtTheStart) {
    lines.push(standalone ? 'repeat sign at the start' : 'with repeat sign at the start')
  }
  if (measure.repeatDotsMarkAtTheEnd) {
    lines.push(standalone ? 'repeat sign at the end' : 'with repeat sign at the end')
  }
  if (measure.endsWithFermata) {
    lines.push(standalone ? 'fermata at the end' : 'ends with fermata')
  }
  return lines
}
