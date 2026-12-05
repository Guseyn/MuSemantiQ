'use strict'

/**
 * Which units of a voice are beamed with the next one, from the beams the
 * reader read on each note, made to agree with each other. Returns the groups,
 * each a list of the units beamed together, in order.
 *
 * The reader labels the primary beam of every note on its own (`begin`,
 * `continue`, `end`), and the labels of neighbours can contradict: F `begin`,
 * A `end`, C `continue` is one group of three, its middle label wrong. So two
 * neighbours are beamed when either of them says so: the first `begin` or
 * `continue`, or the second `continue` or `end`. They are apart only when both
 * agree, or when either can't be beamed: a grace, a quarter or longer. A rest,
 * printed or added by the mapper for time the voice skips, is inside the group
 * when the notes on both sides of it say so (a beam drawn over a rest, or over
 * a skip in the rhythm as it was read), and ends it otherwise.
 *
 * A group never runs past the voice's last unit in the measure: in MSQ beaming
 * is sticky, so a last unit left beamed with next would beam into the next
 * measure, or on, until something says otherwise. Every beamable unit gets
 * `beamedWithNext` written, true or false, so the text says where each group
 * ends.
 *
 * `entries` are `{ unit, event }`, `event` null for a rest the mapper added.
 */

const OPENS = new Set([ 'begin', 'continue' ])
const CLOSES = new Set([ 'continue', 'end' ])

export default function repairBeamGroups (entries) {
  const primaryOf = ({ event }) => {
    const primary = event && event.beams.find((beam) => beam.level === 1)
    return primary ? primary.value : null
  }
  const beamable = ({ unit, event }) => Boolean(event) && event.kind === 'note' && !unit.isRest && !unit.isGrace && unit.unitDuration <= 1 / 8
  const shortRest = ({ unit }) => Boolean(unit.isRest) && unit.unitDuration <= 1 / 8
  // the next note after the short rests from `index` on, if only such rests are between
  const noteAfterRests = (index) => {
    let at = index
    while (entries[at] && shortRest(entries[at])) {
      at++
    }
    return entries[at] && beamable(entries[at]) ? entries[at] : null
  }
  const groups = []
  let group = []
  let opener = null
  entries.forEach((entry, index) => {
    if (shortRest(entry) && group.length > 0) {
      const after = noteAfterRests(index)
      const inside = Boolean(after) && OPENS.has(primaryOf(opener)) && CLOSES.has(primaryOf(after))
      entry.unit.beamedWithNext = inside
      if (inside) {
        group.push(entry.unit)
        return
      }
    }
    if (!beamable(entry)) {
      if (group.length > 1) {
        groups.push(group)
      }
      group = []
      return
    }
    group.push(entry.unit)
    opener = entry
    const next = entries[index + 1]
    const joined = Boolean(next) && (
      (beamable(next) && (OPENS.has(primaryOf(entry)) || CLOSES.has(primaryOf(next)))) ||
      (shortRest(next) && OPENS.has(primaryOf(entry)) && Boolean(noteAfterRests(index + 1)) && CLOSES.has(primaryOf(noteAfterRests(index + 1))))
    )
    entry.unit.beamedWithNext = joined
    if (!joined) {
      if (group.length > 1) {
        groups.push(group)
      }
      group = []
    }
  })
  return groups
}
