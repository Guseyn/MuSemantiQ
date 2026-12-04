'use strict'

/**
 * Marks that run across units, written as their own commands: every span
 * command a page needs, kind by kind, as the lines to write after all of the
 * page's music.
 *
 * A slur, a tuplet, an octave sign, a hairpin or a simile of beats is not a
 * property of one unit: the schema stamps the units it touches with the same
 * key, and marks the last one `finish`. So they cannot be written while walking
 * units — the whole page has to be seen first, the units carrying each key
 * collected, and one command written naming where the mark starts and ends.
 *
 * A span can leave its measure, and some can leave their stave, so every
 * command is written after all of the music, at the end of the page, and names
 * its units in full rather than relying on where the music has got to:
 *
 *   slur in measure 2, on stave 1 from unit 1 to unit 4
 *   slur in voice 2
 *   starts at unit 3 in measure 1 on stave 1
 *   finishes at unit 2 in measure 2 on stave 1
 *
 * How the parser finds a unit decides what has to be said:
 *
 *   - A unit number counts within its measure and voice, and a measure number
 *     within its page line. Without a measure, units would be counted across the
 *     whole line instead, so the measure is always named.
 *   - With the stave or the voice left out, the parser takes the first stave or
 *     voice that has a unit at that number, so the first one can be left out
 *     and any other has to be named.
 *   - The line, when it is not named, is the line the music has got to — the
 *     last one, here — so it is named whenever the page has more than one.
 *   - An endpoint can carry its own measure, and for slurs and glissandos its own
 *     stave; the line and the voice, and for the other spans the stave, belong to
 *     the command and so are shared by both ends.
 *
 * Commands of one kind are written in the order of their keys. The parser hands
 * out keys by counting the commands of each kind, so writing them in this order
 * is what gives every span its own key back.
 *
 * A span cannot cross from one page line to the next: the language has no way
 * to name a second line for one end. The parser never builds such a span; one
 * that a page schema built some other way holds is cut at the line break (see
 * `splitAtLineBreaks.js`).
 */

import SPAN_KINDS from '#msq/language/serializer/spans/spanKinds.js'
import collectSpans from '#msq/language/serializer/spans/collectSpans.js'
import serializeSpan from '#msq/language/serializer/spans/serializeSpan.js'
import locateMeasuresOnLines from '#msq/language/serializer/common/locateMeasuresOnLines.js'

export default function serializeSpans (measures) {
  const locations = locateMeasuresOnLines(measures)
  const pageHasManyLines = locations.some((one) => one.lineIndex > 0)
  const lines = []
  for (const kind of SPAN_KINDS) {
    for (const span of collectSpans(measures, locations, kind.field)) {
      const command = serializeSpan(span, kind, pageHasManyLines)
      if (command.length > 0) {
        lines.push('', ...command)
      }
    }
  }
  return lines
}
