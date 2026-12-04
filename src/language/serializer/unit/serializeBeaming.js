'use strict'

/**
 * Whether a unit opens, continues or closes a beam.
 *
 * Beaming is sticky in the source: a run carries on until something stops it.
 * So the unit that starts one says `beamed`, and the unit that ends one has to
 * say `not beamed` — but only then, since saying it where no run is open
 * changes what is read back.
 */
export default function serializeBeaming (unit, previousWasBeamed) {
  if (unit.beamedWithNext) {
    return [ unit.beamedWithNextWithJustOneBeam ? 'beamed with only primary line' : 'beamed with next' ]
  }
  return previousWasBeamed ? [ 'not beamed' ] : []
}
