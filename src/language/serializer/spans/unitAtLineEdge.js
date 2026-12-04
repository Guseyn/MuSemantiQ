'use strict'

/**
 * The first or last unit of a page line, in the stave and voice of `like`, as an
 * occurrence carrying `mark`; or nothing, when that voice has no units there.
 */
export default function unitAtLineEdge (measures, locations, lineIndex, like, edge, mark) {
  const measureIndexes = locations
    .map((location, measureIndex) => location.lineIndex === lineIndex ? measureIndex : -1)
    .filter((measureIndex) => measureIndex !== -1)
  const measureIndex = edge === 'first' ? measureIndexes[0] : measureIndexes[measureIndexes.length - 1]
  const stave = (measures[measureIndex].stavesParams || [])[like.staveIndex]
  const units = ((stave && stave.voicesParams) || [])[like.voiceIndex] || []
  if (units.length === 0) {
    return null
  }
  return {
    ...locations[measureIndex],
    measureIndex,
    staveIndex: like.staveIndex,
    voiceIndex: like.voiceIndex,
    unitIndex: edge === 'first' ? 0 : units.length - 1,
    mark
  }
}
