'use strict'

/**
 * A beamed group across two staves (`reading.crossStaveBeams`, its notes
 * already one after the other in time, by `alignCrossStaveBeams`), written as
 * one group, as it is printed: in the voice of the stave its first note is on,
 * with the notes of the other stave `on next stave` or `on previous stave`.
 *
 * Each note from the other stave goes into that voice where it starts: into
 * time the voice has a gap for, or after its end. In its own voice, a gap as
 * long as the note takes its place, so what comes after it keeps its time, and
 * gaps next to each other are made one. The
 * beams of the group are made one run: `begin` on its first note, `end` on its
 * last, `continue` between, on each level all of its notes have.
 *
 * A group whose notes can't all go in, because the voice has a note at that
 * time, is left as it was: two groups, one on each stave. Changes the reading
 * in place (the mapper's own copy) and returns how many groups were merged.
 */

import addFractions from '#msq/omr/fraction/addFractions.js'
import compareFractions from '#msq/omr/fraction/compareFractions.js'
import createFraction from '#msq/omr/fraction/createFraction.js'
import formatFraction from '#msq/omr/fraction/formatFraction.js'
import parseFraction from '#msq/omr/fraction/parseFraction.js'
import subtractFractions from '#msq/omr/fraction/subtractFractions.js'

const ZERO = createFraction(0)

export default function mergeCrossStaveBeams (reading) {
  if (!reading.crossStaveBeams || reading.crossStaveBeams.length === 0) {
    return 0
  }
  const where = new Map()
  reading.measures.forEach((measure) => {
    measure.staves.forEach((stave, staveIndex) => {
      for (const voice of (stave ? stave.voices : [])) {
        for (const event of voice.events) {
          where.set(event.id, { event, voice, staveIndex, measure })
        }
      }
    })
  })
  let merged = 0
  let gaps = 0
  const gap = (duration) => ({ id: `merged-${++gaps}`, kind: 'gap', duration: formatFraction(duration), onset: null, notes: [], beams: [], marks: [], copied: false })
  for (const group of reading.crossStaveBeams) {
    const members = group.map((id) => where.get(id))
    if (members.some((member) => !member || member.measure !== members[0].measure)) {
      continue
    }
    const owner = members[0]
    const moved = members.filter((member) => member.staveIndex !== owner.staveIndex)
    if (moved.length === 0 || moved.some((member) => Math.abs(member.staveIndex - owner.staveIndex) !== 1)) {
      continue
    }
    // where each moved note starts, in its own voice, before anything moves
    const starts = moved.map((member) => startOf(member.voice.events, member.event))
    let events = [ ...owner.voice.events ]
    const placed = moved.every((member, index) => {
      const next = put(events, member.event, starts[index], gap)
      events = next || events
      return Boolean(next)
    })
    if (!placed) {
      continue
    }
    owner.voice.events = events
    for (const member of moved) {
      const at = member.voice.events.indexOf(member.event)
      member.voice.events.splice(at, 1, gap(parseFraction(member.event.duration)))
      const side = member.staveIndex > owner.staveIndex ? 'next' : 'prev'
      member.event.notes.forEach((note) => {
        note.stave = side
      })
    }
    for (const voice of new Set(moved.map((member) => member.voice))) {
      voice.events = withGapsJoined(voice.events, gap)
    }
    oneRunOfBeams(members.map((member) => member.event))
    merged++
  }
  return merged
}

function startOf (events, event) {
  return events.slice(0, events.indexOf(event)).reduce((sum, one) => addFractions(sum, parseFraction(one.duration || '0')), ZERO)
}

// the events with `event` put in at `start`, into a gap or after the end; null
// when a note of the voice is there
function put (events, event, start, gap) {
  const duration = parseFraction(event.duration)
  let at = ZERO
  for (let index = 0; index < events.length; index++) {
    const one = events[index]
    const length = parseFraction(one.duration || '0')
    const end = addFractions(at, length)
    if (compareFractions(start, at) >= 0 && compareFractions(start, end) < 0) {
      if (one.kind !== 'gap' || compareFractions(addFractions(start, duration), end) > 0) {
        return null
      }
      const before = subtractFractions(start, at)
      const after = subtractFractions(end, addFractions(start, duration))
      return [
        ...events.slice(0, index),
        ...(compareFractions(before, ZERO) > 0 ? [ gap(before) ] : []),
        event,
        ...(compareFractions(after, ZERO) > 0 ? [ gap(after) ] : []),
        ...events.slice(index + 1)
      ]
    }
    at = end
  }
  if (compareFractions(start, at) < 0) {
    return null
  }
  return [ ...events, ...(compareFractions(start, at) > 0 ? [ gap(subtractFractions(start, at)) ] : []), event ]
}

// gaps next to each other, made one
function withGapsJoined (events, gap) {
  const joined = []
  for (const event of events) {
    const last = joined[joined.length - 1]
    if (event.kind === 'gap' && last && last.kind === 'gap' && compareFractions(parseFraction(last.duration), ZERO) > 0 && compareFractions(parseFraction(event.duration), ZERO) > 0) {
      joined[joined.length - 1] = gap(addFractions(parseFraction(last.duration), parseFraction(event.duration)))
      continue
    }
    joined.push(event)
  }
  return joined
}

function oneRunOfBeams (events) {
  const levels = Math.min(...events.map((event) => event.beams.length))
  events.forEach((event, index) => {
    const value = index === 0 ? 'begin' : (index === events.length - 1 ? 'end' : 'continue')
    event.beams = Array.from({ length: Math.max(1, levels) }, (_, level) => ({ level: level + 1, value }))
  })
}
