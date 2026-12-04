'use strict'

/**
 * A stave's directions, put on the units and the measure: a dynamic goes on its
 * unit (the first one, when the reader put two on one unit), a clef before its unit, and a segno or a coda on the measure (at its
 * end when it sits on the last unit of a voice, at its start otherwise).
 */

import CLEF_NAMES from '#msq/omr/pageSchema/clefNames.js'

export default function applyDirections (stave, measureParams, context) {
  for (const direction of stave.directions) {
    const placed = context.unitOfEvent.get(direction.atEvent || direction.beforeEvent)
    if (!placed) {
      continue
    }
    if (direction.kind === 'dynamic') {
      const already = (placed.unit.articulationParams || []).some((mark) => mark.name === 'dynamicMark')
      if (already) {
        continue
      }
      placed.unit.articulationParams = [
        ...(placed.unit.articulationParams || []),
        { name: 'dynamicMark', textValue: direction.value, direction: direction.below ? 'down' : 'up' }
      ]
    } else if (direction.kind === 'clef' && CLEF_NAMES[direction.clef]) {
      placed.unit.clefBefore = CLEF_NAMES[direction.clef].name
    } else if (direction.kind === 'segno' || direction.kind === 'coda') {
      const isLast = placed.voiceUnits[placed.voiceUnits.length - 1] === placed.unit
      measureParams[direction.kind === 'segno' ? 'sign' : 'coda'] = { measurePosition: isLast ? 'end' : 'start' }
    }
  }
}
