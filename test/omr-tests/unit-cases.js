'use strict'

/**
 * The small cases of the OMR tests (`scripts/omr-tests.js`): one rule each, as
 * `[ name, run ]`, where `run` throws when the rule is broken.
 */

import assert from 'assert'

import createFraction from '#msq/omr/fraction/createFraction.js'
import addFractions from '#msq/omr/fraction/addFractions.js'
import parseFraction from '#msq/omr/fraction/parseFraction.js'
import formatFraction from '#msq/omr/fraction/formatFraction.js'
import writtenDuration from '#msq/omr/reading/writtenDuration.js'
import assignTuplets from '#msq/omr/reading/assignTuplets.js'
import groupChordMembers from '#msq/omr/reading/groupChordMembers.js'
import splitIntoRestValues from '#msq/omr/pageSchema/splitIntoRestValues.js'
import tupletValue from '#msq/omr/pageSchema/tupletValue.js'
import keySignatureNameOfFifths from '#msq/omr/pageSchema/keySignatureNameOfFifths.js'
import calculateStemDirection from '#msq/omr/pageSchema/calculateStemDirection.js'
import calculateInstrumentLines from '#msq/omr/pageSchema/calculateInstrumentLines.js'
import collectLowConfidenceComments from '#msq/omr/pageSchema/collectLowConfidenceComments.js'
import describeQuarters from '#msq/omr/pageSchema/describeQuarters.js'

const note = (step, octave) => ({ step, octave })
const tupletEvent = (type, upstreamTuplet, upstreamTupletMark = '') => ({ kind: 'note', type, dots: 0, upstreamTuplet, upstreamTupletMark, tuplet: null })
const ratios = (events) => events.map((event) => event.tuplet ? `${event.tuplet.actual}/${event.tuplet.normal}:${event.tuplet.bracket}` : 'none')

const UNIT_CASES = [
  [ 'fraction-sums-are-exact', () => {
    assert.deepStrictEqual(addFractions(createFraction(1, 3), createFraction(1, 6)), createFraction(1, 2))
    assert.strictEqual(formatFraction(parseFraction('6/4')), '3/2')
    assert.strictEqual(formatFraction(parseFraction(1 / 3)), '1/3')
  } ],
  [ 'written-duration-with-dots', () => {
    assert.strictEqual(formatFraction(writtenDuration('quarter', 1)), '3/2')
    assert.strictEqual(formatFraction(writtenDuration('half', 2)), '7/2')
    assert.strictEqual(formatFraction(writtenDuration('16th')), '1/4')
  } ],
  [ 'rests-that-fill-a-length', () => {
    assert.deepStrictEqual(splitIntoRestValues(createFraction(3)), [ { unitDuration: 1 / 2, numberOfDots: 1 } ])
    assert.deepStrictEqual(splitIntoRestValues(createFraction(7, 2)), [ { unitDuration: 1 / 2, numberOfDots: 1 }, { unitDuration: 1 / 8 } ])
    assert.strictEqual(splitIntoRestValues(createFraction(1, 3)), null)
  } ],
  [ 'lengths-in-words', () => {
    assert.strictEqual(describeQuarters(createFraction(1)), '1 quarter')
    assert.strictEqual(describeQuarters(createFraction(3, 2)), '3/2 quarters')
    assert.strictEqual(describeQuarters(createFraction(1, 3)), '1/3 of a quarter')
  } ],
  [ 'tuplet-values-msq-assumes', () => {
    assert.strictEqual(tupletValue({ actual: 3, normal: 2 }), '3')
    assert.strictEqual(tupletValue({ actual: 6, normal: 4 }), '6')
    assert.strictEqual(tupletValue({ actual: 6, normal: 3 }), '6:3')
    assert.strictEqual(tupletValue({ actual: 11, normal: 10 }), '11')
  } ],
  [ 'tuplet-runs-without-brackets', () => {
    const events = [ tupletEvent('eighth', '3/2'), tupletEvent('eighth', '3/2'), tupletEvent('eighth', '3/2'), tupletEvent('quarter', '3/2'), tupletEvent('eighth', '3/2') ]
    assert.deepStrictEqual(ratios(assignTuplets(events)), [ '3/2:start', '3/2:null', '3/2:stop', '3/2:start', '3/2:stop' ])
    assert.ok(events.every((event) => !('upstreamTuplet' in event)))
  } ],
  [ 'tuplet-runs-of-equal-ratios', () => {
    const events = [ '3/2', '6/4', '6/4', '3/2', '6/4', '6/4' ].map((ratio) => tupletEvent('16th', ratio))
    assert.deepStrictEqual(ratios(assignTuplets(events)), [ '3/2:start', '3/2:null', '3/2:stop', '3/2:start', '3/2:null', '3/2:stop' ])
  } ],
  [ 'tuplet-ratio-not-named', () => {
    assert.deepStrictEqual(ratios(assignTuplets([ tupletEvent('eighth', 'other'), tupletEvent('eighth', 'none') ])), [ 'none', 'none' ])
  } ],
  [ 'chord-members-join-their-note', () => {
    const groups = groupChordMembers([ { kind: 'note' }, { kind: 'note', chord: true }, { kind: 'rest' }, { kind: 'note', chord: true } ])
    assert.deepStrictEqual(groups.map((group) => group.length), [ 2, 1, 1 ])
  } ],
  [ 'key-signatures-by-fifths', () => {
    assert.strictEqual(keySignatureNameOfFifths(2), 'd major|b minor')
    assert.strictEqual(keySignatureNameOfFifths(-3), 'e flat major|c minor')
    assert.strictEqual(keySignatureNameOfFifths(0), 'c major|a minor')
    assert.strictEqual(keySignatureNameOfFifths(0, -3).split('|')[0], 'e flat major to c major')
    assert.strictEqual(keySignatureNameOfFifths(9), null)
  } ],
  [ 'stems-when-the-reader-saw-none', () => {
    const event = (notes, stem = null) => ({ kind: 'note', stem, notes })
    assert.strictEqual(calculateStemDirection(event([ note('B', 4) ]), { clef: 'G2', voiceIndex: 0, voiceCount: 1 }), 'down')
    assert.strictEqual(calculateStemDirection(event([ note('A', 4) ]), { clef: 'G2', voiceIndex: 0, voiceCount: 1 }), 'up')
    assert.strictEqual(calculateStemDirection(event([ note('E', 3) ]), { clef: 'F4', voiceIndex: 0, voiceCount: 1 }), 'down')
    assert.strictEqual(calculateStemDirection(event([ note('C', 6) ]), { clef: 'G2', voiceIndex: 0, voiceCount: 2 }), 'up')
    assert.strictEqual(calculateStemDirection(event([ note('C', 4) ]), { clef: 'G2', voiceIndex: 1, voiceCount: 2 }), 'down')
    assert.strictEqual(calculateStemDirection(event([ note('C', 4) ], 'down'), { clef: 'G2', voiceIndex: 0, voiceCount: 1 }), 'down')
    assert.strictEqual(calculateStemDirection({ kind: 'rest', notes: [] }, { clef: 'G2', voiceIndex: 0, voiceCount: 1 }), null)
  } ],
  [ 'instrument-lines-from-groups-and-parts', () => {
    const reading = { parts: [ { staveCount: 1 }, { staveCount: 1 }, { staveCount: 2 } ], groups: [ { firstPart: 0, lastPart: 1, symbol: 'bracket' }, { firstPart: 0, lastPart: 2, symbol: 'line' } ] }
    assert.deepStrictEqual(calculateInstrumentLines(reading), [
      { name: 'bracket', staveStartNumber: 0, staveEndNumber: 1 },
      { name: 'brace', staveStartNumber: 2, staveEndNumber: 3 }
    ])
  } ],
  [ 'confidence-comments-under-the-threshold', () => {
    const events = [
      { id: 1, notes: [ { confidence: { pitch: 0.4 } } ], confidence: { presence: 0.9, symbol: 0.9, duration: 0.5, voice: 1, onset: null } },
      { id: 2, notes: [], confidence: { presence: 0.95, symbol: 0.9, duration: 0.9, voice: 1, onset: 0.9 } }
    ]
    const reading = { measures: [ { staves: [ { voices: [ { events } ] } ] } ] }
    const unitOfEvent = new Map([ [ 1, { where: { line: 1, measure: 2, stave: 1, voice: 1, unit: 3 } } ], [ 2, { where: { line: 1, measure: 2, stave: 1, voice: 1, unit: 4 } } ] ])
    const repairs = [ { line: 1, measure: 1, stave: 1, voice: 1, text: 'repaired' } ]
    assert.deepStrictEqual(collectLowConfidenceComments(reading, unitOfEvent, repairs, 0.6), [
      'line 1, measure 1, stave 1, voice 1: repaired',
      'line 1, measure 2, stave 1, voice 1, unit 3: the pitch (0.40)'
    ])
    assert.deepStrictEqual(collectLowConfidenceComments(reading, unitOfEvent, repairs, 0), [ 'line 1, measure 1, stave 1, voice 1: repaired' ])
  } ]
]

export default UNIT_CASES
