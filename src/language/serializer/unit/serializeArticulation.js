'use strict'

/**
 * An articulation, with whatever it carries: a dynamic's text, the accidentals
 * an ornament wears, a trill's wave.
 *
 * An octave sign worn by a single unit is not written as an articulation at
 * all: the language says what it does rather than what it draws.
 */

import serializeCorrection from '#msq/language/serializer/common/serializeCorrection.js'
import serializePlacement from '#msq/language/serializer/unit/serializePlacement.js'

/*
  Articulations whose written name differs from the schema's, and the ones that
  take a value rather than standing alone.
*/
const ARTICULATION_WORDS = {
  leftHandPizzicato: 'left hand pizzicato',
  snapPizzicato: 'snap pizzicato',
  naturalHarmonic: 'natural harmonic',
  upBow: 'up bow',
  downBow: 'down bow',
  dynamicMark: 'dynamic',
  // A label above or below the unit, which the language calls text.
  noteLetter: 'text'
}

export default function serializeArticulation (articulation) {
  if (articulation.name === 'octaveSign') {
    const octave = articulation.textValue === '15' ? 'two octaves' : 'octave'
    return [ `is ${octave} ${articulation.direction}`, serializeCorrection(articulation.yCorrection) ]
      .filter(Boolean).join(' ')
  }

  const name = ARTICULATION_WORDS[articulation.name] || articulation.name
  const parts = [ articulation.textValue === undefined
    ? `with ${name}`
    : `with ${name} "${articulation.textValue}${articulation.subTextValue || ''}"` ]

  if (articulation.inverted) {
    parts.push('inverted')
  }
  if (articulation.withWave) {
    parts.push('with wave after')
  }
  if (articulation.followedAfter) {
    parts.push('after')
  }
  const placement = serializePlacement(articulation)
  if (placement) {
    parts.push(placement)
  }
  if (articulation.keyAbove) {
    parts.push(`with ${articulation.keyAbove} key above`)
  }
  if (articulation.keyBelow) {
    parts.push(`with ${articulation.keyBelow} key below`)
  }
  return parts.join(' ')
}
