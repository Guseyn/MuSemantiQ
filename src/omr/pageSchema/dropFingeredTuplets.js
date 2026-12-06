'use strict'

/**
 * A tuplet the reader made of notes with a fingering over each, which are
 * plain notes: digits over the notes one by one are fingerings, a tuplet's
 * number is one over its group. The reader decides tuplets from the rhythm
 * too, and on a page dense with fingerings it can make a group of them a
 * tuplet where the time didn't add up.
 *
 * A tuplet group (its events from the bracket's `start` to its `stop`, or a
 * run of events of one ratio without a bracket) is taken as plain notes when
 * more than half of its events have a fingering on them (`reading.texts.labels`
 * marked `fingering`, from `readFingerings`): each event lasts its written
 * value again (its duration times `actual / normal`), and the events after it
 * in the voice start later by as much.
 *
 * Changes the reading in place (the mapper's own copy) and returns how many
 * groups were taken as plain notes.
 */

import addFractions from '#msq/omr/fraction/addFractions.js'
import createFraction from '#msq/omr/fraction/createFraction.js'
import formatFraction from '#msq/omr/fraction/formatFraction.js'
import multiplyFractions from '#msq/omr/fraction/multiplyFractions.js'
import parseFraction from '#msq/omr/fraction/parseFraction.js'

export default function dropFingeredTuplets (reading) {
  const fingered = new Set(((reading.texts && reading.texts.labels) || [])
    .filter((label) => label.fingering)
    .map((label) => label.event))
  if (fingered.size === 0) {
    return 0
  }
  let dropped = 0
  for (const measure of reading.measures) {
    for (const stave of measure.staves) {
      for (const voice of (stave ? stave.voices : [])) {
        const groups = tupletGroups(voice.events)
        const plain = groups.filter((group) => group.filter((event) => fingered.has(event.id)).length * 2 > group.length)
        if (plain.length === 0) {
          continue
        }
        for (const group of plain) {
          for (const event of group) {
            const { actual, normal } = event.tuplet
            event.duration = formatFraction(multiplyFractions(parseFraction(event.duration), createFraction(actual, normal)))
            delete event.tuplet
          }
          dropped++
        }
        let onset = createFraction(0)
        for (const event of voice.events) {
          if (event.onset !== null && event.onset !== undefined) {
            event.onset = formatFraction(onset)
          }
          onset = addFractions(onset, parseFraction(event.duration || '0'))
        }
      }
    }
  }
  return dropped
}

// the events of each tuplet of a voice, in order
function tupletGroups (events) {
  const groups = []
  let group = null
  for (const event of events) {
    const tuplet = event.tuplet
    const sameRatio = group && tuplet && tuplet.actual === group[0].tuplet.actual && tuplet.normal === group[0].tuplet.normal
    if (!tuplet || !sameRatio || tuplet.bracket === 'start') {
      group = tuplet ? [] : null
      if (group) {
        groups.push(group)
      }
    }
    if (group) {
      group.push(event)
      if (tuplet.bracket === 'stop') {
        group = null
      }
    }
  }
  return groups
}
