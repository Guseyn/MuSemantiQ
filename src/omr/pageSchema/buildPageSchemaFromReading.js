'use strict'

/**
 * A page schema from a reading (see `reading/readingShape.md`): what the
 * serializer turns into MSQ text.
 *
 * The page keeps the source's layout: one MSQ line per system, so the text
 * lines up with the paper when it is corrected. Measures are written in order;
 * a measure's staves in the reading's order (part by part).
 *
 * At the start of every line each stave states its clef again, and a key
 * signature is declared `for each line`, as MSQ starts a line without one
 * otherwise. A key that goes back to none inside a line is written with the
 * naturals that cancel the old one (`e flat major to c major`), and only for
 * that line; at a line start it is plain `c major`, for each line. The brackets and braces are declared once, for each line, too.
 * Every note is written with its octave and only its printed accidental.
 *
 * A chord printed across two staves (`reading.crossStaveChords`) is written as
 * one, on one of them, with the notes of the other `on next stave` or `on
 * previous stave` (`joinCrossStaveChords`). A chord with a second, whose heads
 * on each side of the stem were read as two notes one after the other
 * (`reading.splitChords`), is written as one (`joinSplitChords`). The notes of
 * a beamed group across two staves (`reading.crossStaveBeams`) follow each
 * other in time (`alignCrossStaveBeams`), and the group is written as one, in
 * the voice of its first note (`mergeCrossStaveBeams`). A tuplet the reader
 * made of notes with a fingering over most of them is plain notes
 * (`dropFingeredTuplets`).
 *
 * It never throws on a reading: what does not fit is repaired where it is and
 * recorded. Returns `{ pageSchema, comments, repairs }`; `comments` are the
 * lines `collectLowConfidenceComments` makes, for the uncertain units under
 * `confidenceCommentThreshold` and the repairs.
 */

import CLEF_NAMES from '#msq/omr/pageSchema/clefNames.js'
import keySignatureNameOfFifths from '#msq/omr/pageSchema/keySignatureNameOfFifths.js'
import calculateVoiceParams from '#msq/omr/pageSchema/calculateVoiceParams.js'
import calculateInstrumentLines from '#msq/omr/pageSchema/calculateInstrumentLines.js'
import createRestUnit from '#msq/omr/pageSchema/createRestUnit.js'
import splitIntoRestValues from '#msq/omr/pageSchema/splitIntoRestValues.js'
import applySpans from '#msq/omr/pageSchema/applySpans.js'
import applyDirections from '#msq/omr/pageSchema/applyDirections.js'
import applyVoltas from '#msq/omr/pageSchema/applyVoltas.js'
import applyTexts from '#msq/omr/pageSchema/applyTexts.js'
import collectLowConfidenceComments from '#msq/omr/pageSchema/collectLowConfidenceComments.js'
import parseFraction from '#msq/omr/fraction/parseFraction.js'
import joinCrossStaveChords from '#msq/omr/pageSchema/joinCrossStaveChords.js'
import joinSplitChords from '#msq/omr/pageSchema/joinSplitChords.js'
import dropGraceGaps from '#msq/omr/pageSchema/dropGraceGaps.js'
import separateCentredNotes from '#msq/omr/pageSchema/separateCentredNotes.js'
import alignCrossStaveBeams from '#msq/omr/pageSchema/alignCrossStaveBeams.js'
import mergeCrossStaveBeams from '#msq/omr/pageSchema/mergeCrossStaveBeams.js'
import dropFingeredTuplets from '#msq/omr/pageSchema/dropFingeredTuplets.js'

// a count read by OCR with less confidence than this is listed to check
const DOUBTFUL_COUNT = 0.8
const CLOSING_BAR_LINE_NAMES = { double: 'doubleBarLine', final: 'boldDoubleBarLine', dashed: 'dottedBarLine', dotted: 'dottedBarLine' }

export default function buildPageSchemaFromReading (givenReading, { confidenceCommentThreshold = 0.6 } = {}) {
  // what was read as two is made one, a centred note gets a voice of its own,
  // and so on: on a copy, so the reading given stays as it was read
  const reading = structuredClone(givenReading)
  joinSplitChords(reading)
  dropFingeredTuplets(reading)
  separateCentredNotes(reading)
  dropGraceGaps(reading)
  alignCrossStaveBeams(reading)
  mergeCrossStaveBeams(reading)
  const joinedChords = joinCrossStaveChords(reading)
  const context = {
    unitOfEvent: new Map(),
    eventOfNote: new Map(),
    counters: { tuplet: 0, slur: 0, hairpin: 0, octave: 0, pedal: 0, volta: 0, forEachLine: 0 },
    repairs: []
  }
  const staveCount = reading.parts.reduce((sum, part) => sum + part.staveCount, 0)
  const lineOfMeasure = []
  const measureOnLine = []
  reading.systems.forEach((system, systemIndex) => {
    for (let index = 0; index < system.measureCount; index++) {
      lineOfMeasure[system.firstMeasure + index] = systemIndex + 1
      measureOnLine[system.firstMeasure + index] = index + 1
    }
  })

  const carriedClefs = []
  let carriedKey = 0
  let carriedTime = null
  const measuresParams = reading.measures.map((measure, measureIndex) => {
    const line = lineOfMeasure[measureIndex] || 1
    const startsLine = measureIndex === 0 || lineOfMeasure[measureIndex - 1] !== line
    const isLastOnLine = measureIndex < reading.measures.length - 1 && lineOfMeasure[measureIndex + 1] !== line
    const present = measure.staves.filter(Boolean)
    const first = present[0] || null
    const params = { closingBarLineName: 'barLine', pageLineNumber: line }
    if (isLastOnLine) {
      params.isLastMeasureOnPageLine = true
    }
    const where = { line, measure: measureOnLine[measureIndex] || measureIndex + 1 }

    if (measureIndex === 0) {
      const connectionsParams = calculateInstrumentLines(reading)
        .map((connection) => ({ ...connection, forEachLineId: context.counters.forEachLine++ }))
      if (connectionsParams.length > 0) {
        params.connectionsParams = connectionsParams
      }
      reading.groups
        .filter((group) => group.symbol !== 'brace' && group.symbol !== 'bracket')
        .forEach(() => context.repairs.push({ ...where, kind: 'groupLine', text: 'a line joining staves was left out: MSQ joins staves with braces and brackets' }))
    }

    if (first) {
      if (first.key !== carriedKey) {
        // Naturals cancelling the old key are printed only inside a line: a line starts with its own key.
        const keySignatureName = keySignatureNameOfFifths(first.key, startsLine ? 0 : carriedKey)
        if (keySignatureName) {
          params.keySignatureName = keySignatureName
          if (first.key !== 0 || startsLine) {
            params.keySignatureNameForEachLineId = context.counters.forEachLine++
          }
        }
        carriedKey = first.key
      }
      // a key changed inside the measure (written before its unit, by
      // applyDirections) is the key the next measure starts in
      const keyChanges = (first.directions || []).filter((direction) => direction.kind === 'key')
      if (keyChanges.length > 0) {
        carriedKey = keyChanges[keyChanges.length - 1].key
      }
      if (first.time !== 'other' && (first.time !== carriedTime || (first.timeShown && measureIndex === 0))) {
        const [ numerator, denominator ] = first.time.split('/')
        params.timeSignatureParams = { numerator, denominator }
        carriedTime = first.time
      }
      const ends = present.map((stave) => stave.barLines.end).filter(Boolean)
      if (ends.includes('repeatEnd')) {
        params.repeatDotsMarkAtTheEnd = true
      }
      const closing = ends.map((end) => CLOSING_BAR_LINE_NAMES[end]).find(Boolean)
      if (closing) {
        params.closingBarLineName = closing
      }
      if (present.some((stave) => stave.barLines.start === 'repeatStart')) {
        params.repeatDotsMarkAtTheStart = true
      }
    }

    const isWholeRest = present.length > 0 && present.every((stave) => stave.measureRest || stave.multiRest)
    const repeats = present.length > 0 && present.every((stave) => stave.repeatsPrevious)
    if (isWholeRest) {
      params.isMeasureRest = true
      if (present.some((stave) => stave.multiRest)) {
        const multiRest = present.map((stave) => stave.multiRest).find((rest) => rest && rest.count)
        if (multiRest) {
          params.multiMeasureRestCount = `${multiRest.count}`
          if (typeof multiRest.confidence === 'number' && multiRest.confidence < DOUBTFUL_COUNT) {
            context.repairs.push({ ...where, kind: 'multiRestCount', text: `a rest of ${multiRest.count} measures: the number was read with some doubt (${multiRest.confidence.toFixed(2)})` })
          }
        } else {
          context.repairs.push({ ...where, kind: 'multiRestCount', text: 'a rest of several measures: how many was not read, so it is written as one' })
        }
      }
    } else if (repeats) {
      params.similePreviousMeasureCount = '1'
    }

    const measureLength = measure.length ? parseFraction(measure.length) : null
    params.stavesParams = []
    for (let staveIndex = 0; staveIndex < staveCount; staveIndex++) {
      const stave = measure.staves[staveIndex]
      const staveParams = {}
      const readClef = stave ? stave.clef : carriedClefs[staveIndex]
      const clef = CLEF_NAMES[readClef] ? readClef : 'G2'
      if (startsLine || clef !== carriedClefs[staveIndex]) {
        staveParams.clef = CLEF_NAMES[clef].name
        if (CLEF_NAMES[clef].near && clef !== carriedClefs[staveIndex]) {
          context.repairs.push({ ...where, stave: staveIndex + 1, kind: 'clef', text: `the ${clef} clef is written as ${CLEF_NAMES[clef].name}; the notes keep their pitch` })
        }
      }
      const staveWhere = { ...where, stave: staveIndex + 1 }
      if (isWholeRest || repeats) {
        staveParams.voicesParams = [ [] ]
      } else if (!stave || stave.measureRest || stave.multiRest || stave.voices.every((voice) => voice.events.every((event) => event.copied))) {
        const values = (measureLength && splitIntoRestValues(measureLength)) || [ { unitDuration: 1 } ]
        staveParams.voicesParams = [ values.map((value) => createRestUnit(value, values.length === 1 ? { isFullMeasure: true } : {})) ]
        if (!stave) {
          context.repairs.push({ ...staveWhere, kind: 'missingStave', text: 'this stave was not read; it is filled with rests' })
        }
      } else {
        const voices = stave.voices.filter((voice) => voice.events.some((event) => event.kind !== 'gap' && !event.copied))
        staveParams.voicesParams = voices.map((voice, voiceIndex) => {
          voice.events.forEach((event) => event.notes.forEach((note) => context.eventOfNote.set(note.id, event.id)))
          return calculateVoiceParams(voice, {
            clef,
            voiceIndex,
            voiceCount: voices.length,
            measureLength,
            where: { ...staveWhere, voice: voiceIndex + 1 }
          }, context)
        })
        if (staveParams.voicesParams.length === 0) {
          staveParams.voicesParams = [ [] ]
        }
      }
      params.stavesParams.push(staveParams)
      carriedClefs[staveIndex] = stave ? (stave.clefAtEnd || lastClef(stave) || clef) : clef
    }
    return params
  })

  reading.measures.forEach((measure, measureIndex) => {
    measure.staves.forEach((stave) => {
      if (stave) {
        applyDirections(stave, measuresParams[measureIndex], context)
      }
    })
  })
  // a span that starts or ends on the half of a chord that was joined into the other
  for (const [ gapId, chordId ] of joinedChords) {
    if (context.unitOfEvent.has(chordId)) {
      context.unitOfEvent.set(gapId, context.unitOfEvent.get(chordId))
    }
  }
  applySpans(reading, context)
  applyVoltas(reading, measuresParams, context.counters)
  const pageSchema = { measuresParams }
  applyTexts(reading, pageSchema, measuresParams, context, (measureIndex) => ({ line: lineOfMeasure[measureIndex] || 1, measure: measureOnLine[measureIndex] || measureIndex + 1 }))

  const comments = collectLowConfidenceComments(reading, context.unitOfEvent, context.repairs, confidenceCommentThreshold)
  return { pageSchema, comments, repairs: context.repairs }
}

function lastClef (stave) {
  const clefs = stave.directions.filter((direction) => direction.kind === 'clef')
  return clefs.length > 0 ? clefs[clefs.length - 1].clef : null
}
