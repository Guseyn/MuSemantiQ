'use strict'

/**
 * One stave of one measure of a reading, from upstream's record of that staff
 * in that bar: its state (clef, key, meter), its bar-line marks and its voices.
 *
 * Directions are added later, once every event of the page exists (see
 * `createDirections`); `registerEvent` is told about every event and note made
 * here, so that spans can find them by their upstream ids.
 */

import END_BAR_LINE_NAMES from '#msq/omr/reading/endBarLineNames.js'
import groupChordMembers from '#msq/omr/reading/groupChordMembers.js'
import createEvent from '#msq/omr/reading/createEvent.js'
import assignTuplets from '#msq/omr/reading/assignTuplets.js'

export default function createStave (upstream, part, staveInPart, registerEvent) {
  const { state, marks } = upstream
  const voices = upstream.voices.map(({ voice, events }) => {
    const readingEvents = groupChordMembers(events).map((members) => {
      const event = createEvent(members)
      registerEvent(event, members, upstream.staff)
      return event
    })
    return { voice, events: assignTuplets(readingEvents) }
  })
  return {
    part,
    staveInPart,
    clef: state.clef,
    clefAtEnd: marks.endClef || null,
    key: typeof state.key === 'number' ? state.key : 0,
    time: state.time || 'other',
    timeShown: Boolean(marks.meter),
    barLines: {
      start: marks.left === 'repeat_start' ? 'repeatStart' : null,
      end: END_BAR_LINE_NAMES[marks.right] || null
    },
    endings: (marks.endings || []).map(([ label ]) => label),
    measureRest: voices.some(({ events }) => events.some((event) => event.kind === 'measureRest')),
    multiRest: marks.multirest ? { count: null } : null,
    repeatsPrevious: Boolean(marks.repeatBar),
    directions: [],
    voices
  }
}
