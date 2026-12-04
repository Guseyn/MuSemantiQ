'use strict'

/**
 * A unit without the glissandos that are written as their own commands, so
 * that it does not state them a second time.
 */
export default function withoutSpanGlissandos (unit, spanGlissandoKeys) {
  if (!unit.glissandoMarks || !unit.glissandoMarks.some((mark) => spanGlissandoKeys.has(mark.key))) {
    return unit
  }
  const glissandoMarks = unit.glissandoMarks.filter((mark) => !spanGlissandoKeys.has(mark.key))
  return { ...unit, glissandoMarks: glissandoMarks.length > 0 ? glissandoMarks : undefined }
}
