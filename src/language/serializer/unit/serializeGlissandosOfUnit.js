'use strict'

/**
 * The glissandos written on a unit: the ones that leave it, before or after,
 * towards a measure or not.
 *
 * A glissando's far end and one given a form are drawn between two named
 * units, so they are written as their own commands once the whole page is
 * known, and are left out here.
 */
export default function serializeGlissandosOfUnit (glissandoMarks) {
  const parts = []
  for (const glissando of glissandoMarks || []) {
    if (glissando.finish || glissando.form) {
      continue
    }
    const where = glissando.before
      ? [ 'before', glissando.beforeMeasure ? `measure ${glissando.beforeMeasure}` : '' ]
      : [ 'after', glissando.afterMeasure ? `measure ${glissando.afterMeasure}` : '' ]
    parts.push(`with glissando ${[ ...where, glissando.direction ].filter(Boolean).join(' ')}`.trim())
  }
  return parts
}
