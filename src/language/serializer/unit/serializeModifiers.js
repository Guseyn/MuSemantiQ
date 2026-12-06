'use strict'

/**
 * Everything that attaches to one unit, in the order the language reads most
 * naturally.
 *
 * Two places in the order are not a matter of taste. The stem is always written
 * out: the parser infers one when the source is silent, and saying it is what
 * makes a schema round-trip. And `after measure`, a pedal released past the bar
 * line, has to be the last thing on the line, since anything after it reads as
 * a command of its own; so that release waits until the stem has been written.
 */

import serializeDots from '#msq/language/serializer/unit/serializeDots.js'
import serializeKeys from '#msq/language/serializer/unit/serializeKeys.js'
import serializeArticulation from '#msq/language/serializer/unit/serializeArticulation.js'
import serializeBreathMark from '#msq/language/serializer/unit/serializeBreathMark.js'
import serializeArpeggio from '#msq/language/serializer/unit/serializeArpeggio.js'
import serializeSimileOfUnit from '#msq/language/serializer/unit/serializeSimileOfUnit.js'
import serializeTremolo from '#msq/language/serializer/unit/serializeTremolo.js'
import serializeTies from '#msq/language/serializer/unit/serializeTies.js'
import serializePedal from '#msq/language/serializer/unit/serializePedal.js'
import serializeGlissandosOfUnit from '#msq/language/serializer/unit/serializeGlissandosOfUnit.js'
import serializeParentheses from '#msq/language/serializer/unit/serializeParentheses.js'
import serializeLyrics from '#msq/language/serializer/unit/serializeLyrics.js'
import serializeChordLetter from '#msq/language/serializer/unit/serializeChordLetter.js'
import serializeBeaming from '#msq/language/serializer/unit/serializeBeaming.js'

export default function serializeModifiers (unit, isChord, previousWasBeamed) {
  const parts = []

  const dots = serializeDots(unit.numberOfDots)
  if (dots) {
    parts.push(dots)
  }
  if (unit.isGrace) {
    parts.push(unit.hasGraceCrushLine ? 'is crushed grace' : 'is grace')
  }
  if (unit.isFullMeasure) {
    parts.push('is centralized')
  }
  parts.push(...serializeKeys(unit, isChord))
  parts.push(...(unit.articulationParams || []).map(serializeArticulation))
  if (unit.clefBefore) {
    parts.push(`with ${unit.clefBefore} clef before`)
  }
  if (unit.keySignatureBefore) {
    parts.push(`with key signature ${unit.keySignatureBefore.split('|')[0]} before`)
  }
  if (unit.breathMarkBefore) {
    parts.push(serializeBreathMark(unit.breathMarkBefore))
  }
  if (unit.arpeggiated) {
    parts.push(serializeArpeggio(unit.arpeggiated))
  }
  parts.push(...serializeSimileOfUnit(unit.simileMark))
  if (unit.tremoloParams) {
    parts.push(...serializeTremolo(unit.tremoloParams))
  }
  parts.push(...serializeTies(unit))

  const pedal = unit.pedalMark ? serializePedal(unit.pedalMark) : []
  const pedalGoesLast = Boolean(unit.pedalMark && unit.pedalMark.tillEndOfMeasure)
  if (!pedalGoesLast) {
    parts.push(...pedal)
  }
  parts.push(...serializeGlissandosOfUnit(unit.glissandoMarks))
  if (typeof unit.relatedXCorrection === 'number' && unit.relatedXCorrection !== 0) {
    const distance = Math.abs(unit.relatedXCorrection)
    parts.push(`is ${unit.relatedXCorrection < 0 ? 'left' : 'right'} by ${distance}`)
  }
  parts.push(...serializeParentheses(unit, isChord))
  parts.push(...serializeLyrics(unit.relatedLyrics))
  if (unit.relatedChordLetter) {
    parts.push(serializeChordLetter(unit.relatedChordLetter))
  }
  parts.push(...serializeBeaming(unit, previousWasBeamed))
  if (unit.stemDirection && !unit.isRest) {
    parts.push(`with stem ${unit.stemDirection}`)
  }
  if (pedalGoesLast) {
    parts.push(...pedal)
  }
  return parts
}
