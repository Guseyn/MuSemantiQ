'use strict'

/**
 * The notes a page schema sounds, as written: `{ pitch, measure, onset }` for
 * each, `pitch` a MIDI note number, `measure` counted from 0 on the page and
 * `onset` in quarter notes from the start of that measure, sorted by measure,
 * onset and pitch.
 *
 * The engine's own MIDI does the work (keys, accidentals carried through a
 * measure, clefs, octave signs, ties, tuplets), from a copy of the page with
 * what makes a performance differ from the notation taken out:
 *
 * - repeats, voltas, segno and coda, so every measure sounds once, in the
 *   order it is printed, as in a reference MIDI;
 * - grace units, which take their time from the units around them (a
 *   `clefBefore` or `keySignatureBefore` on one moves to the next unit);
 * - articulations and fermatas, which change when the next unit starts;
 * - breath marks, which the engine plays as a pause before their unit;
 * - arpeggios, glissandos and tremolos, which it plays as a roll, a run of
 *   notes and repeated notes that aren't printed: the notes printed are
 *   counted, and a tremolo not read costs nothing.
 *
 * The engine starts a measure where the shortest voice of the one before it
 * ended, so a voice read a little short would move every later note of the
 * page. In the copy, a voice shorter than the longest one in its measure ends
 * with a rest that makes up the difference, and each measure starts where its
 * longest voice ends. Measures with similes keep their voices as they are.
 *
 * A simile of one or two measures is written out as the measures it stands for,
 * as many times as it is counted, so a simile read as one is the same as the
 * notes it repeats, written out; the engine doesn't play them.
 *
 * A measure with nothing in it (no units, no rest of a whole measure, no
 * simile), as the visual tests start with to declare the staves, takes no
 * time in the engine's MIDI and isn't counted: recognition finds no measure
 * there, and the measures after it keep their numbers.
 *
 * Rests sound as notes of almost no velocity in the engine's MIDI; they are
 * not counted. Durations are not returned: the engine shortens staccato notes,
 * and a sequenced MIDI shortens almost every note, so a duration would not say
 * what was printed. The rhythm is in the onsets.
 */

import generateMidi from '#msq/midi/generateMidi.js'
import calculateActualDurationOfUnit from '#msq/midi/calculateActualDurationOfUnit.js'
import fillTupletValuesAuraForEachVoiceInEachStave from '#msq/midi/fillTupletValuesAuraForEachVoiceInEachStave.js'
import releaseTupletValuesAuraForEachVoiceInEachStave from '#msq/midi/releaseTupletValuesAuraForEachVoiceInEachStave.js'
import { Midi } from '#msq/midi/lib/@tonejs/Midi.js'

const PERFORMANCE_FIELDS_OF_MEASURE = [
  'repeatDotsMarkAtTheStart',
  'repeatDotsMarkAtTheEnd',
  'voltaMark',
  'sign',
  'coda',
  'endsWithFermata',
  'tempoMark'
]

// Rests are written with a velocity of 1/127 or so; the softest dynamic is 20.
const SOUNDING_VELOCITY = 0.05
const SMALLEST_DIFFERENCE = 1 / 1024

// A simile of the measure before it, or of the two before it, stands for the
// bars it repeats, as many times as it is counted: the simile measure and the
// empty measures written after it for the room. The engine plays none of them,
// so each becomes a copy of the measure it repeats.
function withSimilesWrittenOut (measures) {
  const isEmpty = (measure) => !measure.stavesParams || measure.stavesParams.every((stave) => (stave.voicesParams || []).every((voice) => voice.length === 0))
  for (let index = 0; index < measures.length; index++) {
    const measure = measures[index]
    const span = measure.simileTwoPreviousMeasuresCount ? 2 : (measure.similePreviousMeasureCount ? 1 : 0)
    if (span === 0 || index < span) {
      continue
    }
    const times = Math.max(1, Number(measure.simileTwoPreviousMeasuresCount || measure.similePreviousMeasureCount) || 1)
    const sources = measures.slice(index - span, index)
    for (let bar = 0; bar < span * times && index + bar < measures.length; bar++) {
      const target = measures[index + bar]
      if (bar > 0 && (!isEmpty(target) || target.similePreviousMeasureCount || target.simileTwoPreviousMeasuresCount)) {
        break
      }
      target.stavesParams = structuredClone(sources[bar % span].stavesParams)
      delete target.similePreviousMeasureCount
      delete target.simileTwoPreviousMeasuresCount
    }
  }
}

function withoutGraceUnits (voice) {
  const units = []
  let carried = {}
  for (const unit of voice) {
    if (unit.isGrace) {
      for (const field of [ 'clefBefore', 'keySignatureBefore' ]) {
        if (unit[field]) {
          carried[field] = unit[field]
        }
      }
      continue
    }
    const plain = { ...carried, ...unit }
    delete plain.articulationParams
    delete plain.breathMarkBefore
    delete plain.arpeggiated
    delete plain.glissandoMarks
    delete plain.tremoloParams
    if (plain.notes) {
      plain.notes = plain.notes.map(({ glissandoMarks, ...note }) => note)
    }
    units.push(plain)
    carried = {}
  }
  return units
}

// The length of a voice in whole notes, or null when it can't be told (a simile).
function lengthOfVoice (voice) {
  const tuplets = {}
  let length = 0
  for (const unit of voice) {
    if (unit.isSimile || unit.isRepetition || typeof unit.unitDuration !== 'number') {
      return null
    }
    fillTupletValuesAuraForEachVoiceInEachStave(tuplets, unit, 'voice')
    length += calculateActualDurationOfUnit(tuplets, unit, 'voice')
    releaseTupletValuesAuraForEachVoiceInEachStave(tuplets, unit, 'voice')
  }
  return length
}

function wholeNotesOfTimeSignature (timeSignatureParams) {
  const numerator = Number(timeSignatureParams?.numerator)
  const denominator = Number(timeSignatureParams?.denominator)
  return numerator > 0 && denominator > 0 ? numerator / denominator : 1
}

export default function notesOfPageSchema (pageSchema, midiSettings = {}) {
  // A page where nothing was read has no measures, and no notes
  if (!pageSchema.measuresParams || pageSchema.measuresParams.length === 0) {
    return []
  }
  const page = structuredClone(pageSchema)
  withSimilesWrittenOut(page.measuresParams)
  const measureStarts = []
  let start = 0
  let meter = 1
  page.measuresParams.forEach((measure, measureIndex) => {
    measure.pageIndex = measure.pageIndex ?? 0
    measure.measureIndexOnPage = measure.measureIndexOnPage ?? measureIndex
    for (const field of PERFORMANCE_FIELDS_OF_MEASURE) {
      delete measure[field]
    }
    if (measure.timeSignatureParams) {
      meter = wholeNotesOfTimeSignature(measure.timeSignatureParams)
    }
    const voices = (measure.stavesParams || []).flatMap((stave) => {
      stave.voicesParams = (stave.voicesParams || []).map(withoutGraceUnits)
      return stave.voicesParams
    })
    const lengths = voices.map(lengthOfVoice)
    const known = lengths.filter((length) => length !== null && length > 0)
    const longest = known.length > 0 ? Math.max(...known) : meter
    if (!lengths.includes(null)) {
      voices.forEach((voice, index) => {
        if (voice.length > 0 && longest - lengths[index] > SMALLEST_DIFFERENCE) {
          voice.push({ notes: [ { id: 0, positionNumber: 2 } ], isRest: true, unitDuration: longest - lengths[index] })
        }
      })
    }
    // a rest of several measures is that many measures: a count read wrong
    // moves every note after it
    const nothingIn = voices.every((voice) => voice.length === 0) && !measure.isMeasureRest && !measure.similePreviousMeasureCount
    const count = nothingIn ? 0 : (measure.isMeasureRest ? Math.max(1, Number(measure.multiMeasureRestCount) || 1) : 1)
    for (let bar = 0; bar < count; bar++) {
      measureStarts.push(start)
      start += longest * 4
    }
  })

  const midi = new Midi(generateMidi(page, [ midiSettings ]).data)
  const quarter = midi.header.ppq
  const measureOf = (onset) => {
    let measure = 0
    while (measure + 1 < measureStarts.length && measureStarts[measure + 1] <= onset + SMALLEST_DIFFERENCE) {
      measure++
    }
    return measure
  }
  return midi.tracks
    .flatMap((track) => track.notes)
    .filter((note) => note.velocity >= SOUNDING_VELOCITY)
    .map((note) => {
      const onset = note.ticks / quarter
      const measure = measureOf(onset)
      return { pitch: note.midi, measure, onset: onset - measureStarts[measure] }
    })
    .sort((a, b) => a.measure - b.measure || a.onset - b.onset || a.pitch - b.pitch)
}
