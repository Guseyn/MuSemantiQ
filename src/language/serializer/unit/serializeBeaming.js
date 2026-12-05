'use strict'

/**
 * Whether a unit opens, continues or closes a beam.
 *
 * Beaming is sticky in the source: a run carries on until something stops it.
 * So the unit that starts one says `beamed with next`, and the unit that ends
 * one has to say `not beamed with next`.
 *
 * A unit of an eighth or shorter, which could be beamed, says `not beamed with
 * next` also when the page says so outright (`beamedWithNext` false) without a
 * run to end: the text then tells where each group ends, and that two groups
 * side by side are two, and an eighth with a flag has a flag on purpose. Where
 * the page says nothing, nothing is written, since saying it would change what
 * is read back: `beamedWithNext` false where it was left out. (A quarter or
 * longer is read back as never beamed whatever is said, so nothing is said.)
 */
export default function serializeBeaming (unit, previousWasBeamed) {
  if (unit.beamedWithNext) {
    return [ unit.beamedWithNextWithJustOneBeam ? 'beamed with only primary line' : 'beamed with next' ]
  }
  const saysNotBeamed = unit.beamedWithNext === false && unit.unitDuration <= 1 / 8
  return previousWasBeamed || saysNotBeamed ? [ 'not beamed with next' ] : []
}
