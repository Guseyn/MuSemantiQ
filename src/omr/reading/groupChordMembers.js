'use strict'

/**
 * A voice's upstream events, grouped so that every group is one event of the
 * reading: a note or rest followed by the chord members that belong to it.
 */
export default function groupChordMembers (upstreamEvents) {
  const groups = []
  for (const upstream of upstreamEvents) {
    const previous = groups[groups.length - 1]
    if (upstream.kind === 'note' && upstream.chord && previous && previous[0].kind === 'note') {
      previous.push(upstream)
    } else {
      groups.push([ upstream ])
    }
  }
  return groups
}
