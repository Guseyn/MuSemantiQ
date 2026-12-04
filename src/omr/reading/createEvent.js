'use strict'

/**
 * One event of a reading from the upstream events that make it: a note or rest,
 * and the chord members after it (upstream writes a chord as one event per
 * note, each but the first marked `chord`).
 *
 * The event takes its id, value, position and marks from the first of them;
 * every one of them becomes a note. The tuplet is filled in afterwards, for the
 * whole voice at once (`assignTuplets`).
 */

import NOTE_TYPE_NAMES from '#msq/omr/reading/noteTypeNames.js'
import MARK_NAMES from '#msq/omr/reading/markNames.js'
import createNote from '#msq/omr/reading/createNote.js'
import createEventConfidence from '#msq/omr/reading/createEventConfidence.js'
import parseFraction from '#msq/omr/fraction/parseFraction.js'
import formatFraction from '#msq/omr/fraction/formatFraction.js'

const KINDS = { note: 'note', rest: 'rest', mrest: 'measureRest', gap: 'gap' }
const GRACE_NAMES = { unacc: 'acciaccatura', acc: 'appoggiatura' }

export default function createEvent (members) {
  const [ first ] = members
  const kind = KINDS[first.kind] || first.kind
  const hasValue = kind === 'note' || kind === 'rest'
  return {
    id: first.id,
    kind,
    type: hasValue ? (NOTE_TYPE_NAMES[first.typ] || first.typ) : null,
    dots: hasValue ? first.dots : 0,
    duration: formatFraction(parseFraction(first.dur)),
    onset: first.onset === null || first.onset === undefined ? null : formatFraction(parseFraction(first.onset)),
    tuplet: null,
    upstreamTuplet: first.tup,
    upstreamTupletMark: first.tupletMark,
    grace: GRACE_NAMES[first.grace] || null,
    stem: first.stem || null,
    beams: (first.beams || []).map(([ level, value ]) => ({ level, value })),
    notes: kind === 'note' ? members.map(createNote) : [],
    marks: [ ...new Set(members.flatMap((member) => member.marks || [])) ]
      .map((mark) => MARK_NAMES[mark])
      .filter(Boolean),
    arpeggiate: members.some((member) => member.arpeggiate),
    copied: Boolean(first.copied),
    x: first.x,
    symbol: first.si >= 0 ? first.si : null,
    confidence: first.copied || kind === 'gap' ? null : createEventConfidence(first.confidence, first.tup)
  }
}
