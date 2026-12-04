'use strict'

/**
 * The position words a span command itself carries: what both of its ends
 * share.
 *
 * The line is named when the page has several. The measure is named here when
 * the span stays in one, or when its kind's ends cannot name their own; the
 * stave likewise, and only when it is not the first. The voice always belongs
 * to the command.
 */
export default function serializeSpanScope (span, kind, pageHasManyLines, inOneMeasure) {
  const { start } = span
  const words = []
  if (pageHasManyLines) {
    words.push(`in line ${start.lineIndex + 1}`)
  }
  if (inOneMeasure || !kind.endpointCoordinates.measure) {
    words.push(`in measure ${start.measureOnLineIndex + 1}`)
  }
  const staveIsShared = inOneMeasure || !kind.endpointCoordinates.stave
  if (staveIsShared && start.staveIndex > 0) {
    words.push(`on stave ${start.staveIndex + 1}`)
  }
  if (start.voiceIndex > 0) {
    words.push(`in voice ${start.voiceIndex + 1}`)
  }
  return words.join(', ')
}
