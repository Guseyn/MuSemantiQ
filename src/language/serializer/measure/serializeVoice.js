'use strict'

/**
 * One voice: its units. The marks that span them are written once for the
 * whole page, after all of its music, since a span can leave its voice's
 * measure.
 *
 * The units a simile stands for are produced by the simile command itself, so
 * writing them out as well would say the same thing twice.
 */

import serializeUnit from '#msq/language/serializer/unit/serializeUnit.js'
import withoutSpanGlissandos from '#msq/language/serializer/measure/withoutSpanGlissandos.js'

export default function serializeVoice (units, spanGlissandoKeys) {
  const written = units
    .filter((one) => !one.isSimile)
    .map((unit) => withoutSpanGlissandos(unit, spanGlissandoKeys))
  return written.flatMap((unit, index) => serializeUnit(unit, written[index - 1]))
}
