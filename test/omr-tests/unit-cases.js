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
import calculateGroupStemDirection from '#msq/omr/pageSchema/calculateGroupStemDirection.js'
import articulationDirection from '#msq/omr/pageSchema/articulationDirection.js'
import repairBeamGroups from '#msq/omr/pageSchema/repairBeamGroups.js'
import splitIntoTupletRests from '#msq/omr/pageSchema/splitIntoTupletRests.js'
import calculatePageStyles from '#msq/omr/pageSchema/calculatePageStyles.js'
import calculateVoiceParams from '#msq/omr/pageSchema/calculateVoiceParams.js'
import separateCentredNotes from '#msq/omr/pageSchema/separateCentredNotes.js'
import dropGraceGaps from '#msq/omr/pageSchema/dropGraceGaps.js'
import mergeCrossStaveBeams from '#msq/omr/pageSchema/mergeCrossStaveBeams.js'
import meterOfLength from '#msq/omr/pageSchema/meterOfLength.js'
import applyDirections from '#msq/omr/pageSchema/applyDirections.js'
import createDirections from '#msq/omr/reading/createDirections.js'
import findClefOctaves from '#msq/omr/reader/findClefOctaves.js'
import findGraceHeads from '#msq/omr/reader/findGraceHeads.js'
import runsPastSystem from '#msq/omr/frontEnd/runsPastSystem.js'
import alignCrossStaveBeams from '#msq/omr/pageSchema/alignCrossStaveBeams.js'
import joinSplitChords from '#msq/omr/pageSchema/joinSplitChords.js'
import findSplitChords from '#msq/omr/reading/findSplitChords.js'
import findCrossStaveChords from '#msq/omr/reading/findCrossStaveChords.js'
import createGrayscaleImage from '#msq/omr/input/createGrayscaleImage.js'
import calculateInstrumentLines from '#msq/omr/pageSchema/calculateInstrumentLines.js'
import collectLowConfidenceComments from '#msq/omr/pageSchema/collectLowConfidenceComments.js'
import describeQuarters from '#msq/omr/pageSchema/describeQuarters.js'
import decodeImageToGrayscale from '#msq/omr/input/decodeImageToGrayscale.js'
import decodePngToGrayscale from '#msq/omr/input/decodePngToGrayscale.js'
import readExifOrientation from '#msq/omr/input/readExifOrientation.js'
import orientGrayscale from '#msq/omr/input/orientGrayscale.js'
import renderPdfPagesToGrayscale from '#msq/omr/input/renderPdfPagesToGrayscale.js'
import correctPageOrientation from '#msq/omr/vision/correctPageOrientation.js'
import flattenIllumination from '#msq/omr/vision/flattenIllumination.js'
import downsampleGrayscale from '#msq/omr/vision/downsampleGrayscale.js'
import collectInkPoints from '#msq/omr/vision/collectInkPoints.js'
import findLineAngle from '#msq/omr/vision/findLineAngle.js'
import drawStaffPage from './drawStaffPage.js'
import translateImageToMsq from '#msq/omr/translateImageToMsq.js'
import translateImagesToMsqPages from '#msq/omr/translateImagesToMsqPages.js'
import onnxRuntimeFiles from '#msq/omr/detector/onnxRuntimeFiles.js'
import { parseOmrArgs } from '../../cli-app/omr.js'
import { generateIntermediateStructuresForSinglePage } from '#msq/language/api.js'
import keepOctavesWritable from '#msq/omr/pageSchema/keepOctavesWritable.js'
import editDistance from './benchmark/editDistance.js'
import compareNotes from './benchmark/compareNotes.js'
import notesOfPageSchema from './benchmark/notesOfPageSchema.js'
import fitPageLineWidth from '#msq/omr/fitPageLineWidth.js'
import fingeringRows from '#msq/omr/detector/fingeringRows.js'
import fitPageLineWidthsOfText from '#msq/omr/fitPageLineWidthsOfText.js'
import { setupFonts, supportedFontNamesFrom } from '#msq/api.js'

const note = (step, octave) => ({ step, octave })
const tupletEvent = (type, upstreamTuplet, upstreamTupletMark = '') => ({ kind: 'note', type, dots: 0, upstreamTuplet, upstreamTupletMark, tuplet: null })
const ratios = (events) => events.map((event) => event.tuplet ? `${event.tuplet.actual}/${event.tuplet.normal}:${event.tuplet.bracket}` : 'none')

const lineAngleOf = (image) => {
  const { image: small } = downsampleGrayscale(image, 1000)
  return findLineAngle(collectInkPoints(small), small.width + small.height, 5).degrees
}
const rejects = async (run, pattern) => {
  await assert.rejects(run, (error) => pattern.test(error.message))
}

/*
  A stand-in for pdf.js and a canvas: every page is 2 × 3 inches, and drawing
  page n fills it with the gray 10n, so that which page was drawn, and how big,
  can be checked without a real PDF or a browser.
*/
function fakePdfjs (numPages) {
  const destroyed = { value: false }
  return {
    destroyed,
    getDocument: () => ({
      destroy: async () => { destroyed.value = true },
      promise: Promise.resolve({
        numPages,
        getPage: async (number) => ({
          getViewport: ({ scale }) => ({ width: 144 * scale, height: 216 * scale }),
          render: ({ canvasContext }) => {
            canvasContext.gray = number * 10
            return { promise: Promise.resolve() }
          },
          cleanup: () => {}
        })
      })
    })
  }
}
const fakeCanvas = (width, height) => ({
  getContext: () => ({
    gray: 255,
    fillRect () {},
    getImageData () {
      const data = new Uint8ClampedArray(width * height * 4)
      for (let index = 0; index < data.length; index += 4) {
        data[index] = data[index + 1] = data[index + 2] = this.gray
        data[index + 3] = 255
      }
      return { data }
    }
  })
})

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
    // the note farthest from the middle line decides a chord
    assert.strictEqual(calculateStemDirection(event([ note('E', 4), note('C', 6) ]), { clef: 'G2', voiceIndex: 0, voiceCount: 1 }), 'down')
    assert.strictEqual(calculateStemDirection(event([ note('A', 3), note('C', 5) ]), { clef: 'G2', voiceIndex: 0, voiceCount: 1 }), 'up')
  } ],
  [ 'one-stem-direction-for-a-beamed-group', () => {
    const layout = { clef: 'G2', voiceIndex: 0, voiceCount: 1 }
    const event = (stem, ...notes) => ({ kind: 'note', stem, notes })
    assert.strictEqual(calculateGroupStemDirection([ event('up', note('G', 4)), event('down', note('D', 5)), event('up', note('A', 4)) ], layout), 'up')
    assert.strictEqual(calculateGroupStemDirection([ event('down', note('G', 4)), event('up', note('D', 5)) ], layout), 'down')
    // none seen: all the notes of the group together, the farthest deciding
    assert.strictEqual(calculateGroupStemDirection([ event(null, note('A', 4)), event(null, note('G', 5)) ], layout), 'down')
    assert.strictEqual(calculateGroupStemDirection([ event(null, note('C', 5)), event(null, note('D', 4)) ], layout), 'up')
  } ],
  [ 'articulations-on-their-side', () => {
    const one = { voiceIndex: 0, voiceCount: 1 }
    assert.strictEqual(articulationDirection('staccato', 'up', one), 'down')
    assert.strictEqual(articulationDirection('staccato', 'down', one), 'up')
    assert.strictEqual(articulationDirection('accent', 'up', one), 'down')
    assert.strictEqual(articulationDirection('fermata', 'up', one), 'up')
    assert.strictEqual(articulationDirection('marcato', 'up', one), 'up')
    assert.strictEqual(articulationDirection('tenuto', null, one), 'up')
    assert.strictEqual(articulationDirection('staccato', 'down', { voiceIndex: 1, voiceCount: 2 }), 'down')
    assert.strictEqual(articulationDirection('staccato', 'up', { voiceIndex: 0, voiceCount: 2 }), 'up')
  } ],
  [ 'beam-groups-from-labels-that-disagree', () => {
    const entry = (value, unitDuration = 1 / 8, extra = {}) => ({
      unit: { unitDuration, ...extra },
      event: { kind: extra.isRest ? 'rest' : 'note', beams: value ? [ { level: 1, value } ] : [] }
    })
    const beamedOf = (entries) => entries.map(({ unit }) => unit.beamedWithNext)
    // F begin, A end, C continue: one group, the middle label wrong
    const three = [ entry('begin'), entry('end'), entry('continue') ]
    assert.deepStrictEqual(repairBeamGroups(three).map((group) => group.length), [ 3 ])
    assert.deepStrictEqual(beamedOf(three), [ true, true, false ])
    // both agree: two groups; the last of the measure ends one
    const two = [ entry('begin'), entry('end'), entry('begin'), entry('end') ]
    assert.deepStrictEqual(repairBeamGroups(two).map((group) => group.length), [ 2, 2 ])
    assert.deepStrictEqual(beamedOf(two), [ true, false, true, false ])
    // a quarter is never beamed, whatever it says
    const quarter = [ entry('begin'), entry('continue', 1 / 4), entry('end') ]
    assert.deepStrictEqual(repairBeamGroups(quarter), [])
    assert.deepStrictEqual(beamedOf(quarter), [ false, undefined, false ])
    // a rest under the beam, when the notes on both sides say so; a rest after the end ends it
    const under = [ entry('begin', 1 / 16), entry(null, 1 / 16, { isRest: true }), entry('end', 1 / 16), entry(null, 1 / 16, { isRest: true }) ]
    assert.deepStrictEqual(repairBeamGroups(under).map((group) => group.length), [ 3 ])
    assert.deepStrictEqual(beamedOf(under), [ true, true, false, undefined ])
  } ],
  [ 'rests-in-a-tuplet-for-a-third-of-a-quarter', () => {
    assert.deepStrictEqual(splitIntoTupletRests(createFraction(1, 3)), { tuplet: { actual: 3, normal: 2 }, rests: [ { unitDuration: 1 / 8 } ] })
    assert.deepStrictEqual(splitIntoTupletRests(createFraction(1, 12)), { tuplet: { actual: 3, normal: 2 }, rests: [ { unitDuration: 1 / 32 } ] })
    assert.strictEqual(splitIntoTupletRests(createFraction(1, 11)), null)
  } ],
  [ 'every-voice-filled-to-the-measure-with-rests-out-of-the-way', () => {
    const context = { counters: { tuplet: 0 }, repairs: [], unitOfEvent: new Map() }
    const voice = {
      events: [
        { id: 1, kind: 'gap', duration: '1', notes: [], beams: [], marks: [] },
        { id: 2, kind: 'note', type: 'quarter', dots: 0, duration: '1', stem: null, notes: [ { id: 9, step: 'C', octave: 4, alter: 0, accidental: null } ], beams: [], marks: [], tuplet: null, grace: null, ties: [], confidence: {} }
      ]
    }
    const units = calculateVoiceParams(voice, { clef: 'G2', voiceIndex: 1, voiceCount: 2, measureLength: createFraction(3), where: { line: 1, measure: 1, stave: 1, voice: 2 } }, context)
    assert.deepStrictEqual(units.map((unit) => [ unit.unitDuration, Boolean(unit.isRest), unit.isRest ? unit.notes[0].positionNumber : null ]), [
      [ 1 / 4, true, 3.5 ], [ 1 / 4, false, null ], [ 1 / 4, true, 3.5 ]
    ])
    assert.deepStrictEqual(context.repairs.map((repair) => repair.kind), [ 'padded' ])
  } ],
  [ 'chords-across-two-staves-found-by-their-stem', () => {
    // two staves of one part, 10 px apart from line to line; three chords
    // read as two halves each: at x 100 a stem crosses the gap, at x 200 it
    // doesn't, and at x 300 the only line across is a bar line
    const image = createGrayscaleImage(400, 300)
    image.data.fill(255)
    const line = (x, from, to) => {
      for (let y = from; y <= to; y++) {
        image.data[y * 400 + x] = 0
      }
    }
    line(106, 40, 190)
    line(206, 40, 90)
    line(300, 50, 190)
    const rd = {
      layout: {
        sp: 10,
        staves: [ { system: 0, x0: 20, x1: 380, y0: 50, y1: 90 }, { system: 0, x0: 20, x1: 380, y0: 150, y1: 190 } ],
        syms: [ { i: 0, staff: 0, cx: 300 } ]
      },
      tok: new Map([ [ 0, { cls: { v: 'barLine_single' } } ] ])
    }
    const half = (id, x) => ({ id, kind: 'note', type: 'quarter', dots: 0, onset: '0', grace: null, x })
    const reading = { measures: [ { staves: [ { voices: [ { events: [ half(1, 100), half(3, 200), half(5, 298) ] } ] }, { voices: [ { events: [ half(2, 101), half(4, 200), half(6, 298) ] } ] } ] } ] }
    const placed = {
      events: [ 1, 3, 5 ].map((id, index) => ({ id, measure: 0, stave: 0, staff: 0, x: [ 100, 200, 298 ][index] }))
        .concat([ 2, 4, 6 ].map((id, index) => ({ id, measure: 0, stave: 1, staff: 1, x: [ 101, 200, 298 ][index] }))),
      staveOfStaff: new Map([ [ 0, { stave: 0, part: 0 } ], [ 1, { stave: 1, part: 0 } ] ])
    }
    assert.deepStrictEqual(findCrossStaveChords(image, rd, reading, placed), [ { upper: 1, lower: 2 } ])
    // staves of two parts are never joined
    placed.staveOfStaff.set(1, { stave: 1, part: 1 })
    assert.deepStrictEqual(findCrossStaveChords(image, rd, reading, placed), [])
  } ],
  [ 'page-styles-from-the-picture', () => {
    const stave = (system, y0) => ({ system, x0: 50, x1: 550, y0, y1: y0 + 40 })
    const reading = {
      layout: { staffSpace: 10, staves: [ stave(0, 100), stave(0, 200), stave(1, 340), stave(1, 440), stave(2, 580), stave(2, 680) ] },
      texts: { title: { text: 'RONDO', size: 4.12 }, subtitle: { text: 'Op. 36', size: 40 } }
    }
    // 500 px is 50 staff spaces, drawn at 8.5 px each; 60 px between staves, 100 between systems
    assert.deepStrictEqual(calculatePageStyles(reading), {
      pageLineMaxWidth: '425',
      intervalBetweenStaves: '6',
      intervalBetweenPageLines: '10',
      titleFontSize: '4.1'
    })
    assert.deepStrictEqual(calculatePageStyles({ texts: {} }), {})
  } ],
  [ 'instrument-lines-from-groups-and-parts', () => {
    const reading = { parts: [ { staveCount: 1 }, { staveCount: 1 }, { staveCount: 2 } ], groups: [ { firstPart: 0, lastPart: 1, symbol: 'bracket' }, { firstPart: 0, lastPart: 2, symbol: 'line' } ] }
    assert.deepStrictEqual(calculateInstrumentLines(reading), [
      { name: 'bracket', staveStartNumber: 0, staveEndNumber: 1 },
      { name: 'brace', staveStartNumber: 2, staveEndNumber: 3 }
    ])
  } ],
  [ 'png-damaged-or-cut-short', async () => {
    const bytes = new Uint8Array(await import('fs').then((fs) => fs.promises.readFile('test/omr-tests/input/png-gray-8bit.png')))
    await rejects(() => decodePngToGrayscale(bytes.subarray(0, 60)), /cut short/)
    const damaged = bytes.slice()
    damaged[40] ^= 0xff
    await rejects(() => decodePngToGrayscale(damaged), /damaged/)
    await rejects(() => decodePngToGrayscale(new Uint8Array([ 1, 2, 3, 4, 5, 6, 7, 8, 9 ])), /not a PNG/)
  } ],
  [ 'pictures-that-are-not-png-or-jpeg', async () => {
    await rejects(() => decodeImageToGrayscale(new TextEncoder().encode('%PDF-1.7 …')), /renderPdfPagesToGrayscale/)
    await rejects(() => decodeImageToGrayscale(new TextEncoder().encode('GIF89a……')), /GIF pictures are read only in a browser/)
    await rejects(() => decodeImageToGrayscale(new Uint8Array(16)), /not a picture this can read/)
    await rejects(() => decodeImageToGrayscale('page.png'), /given as its bytes/)
  } ],
  [ 'exif-orientation-little-endian', () => {
    const tiff = new Uint8Array([ 0x49, 0x49, 42, 0, 8, 0, 0, 0, 1, 0, 0x12, 0x01, 3, 0, 1, 0, 0, 0, 8, 0, 0, 0, 0, 0, 0, 0 ])
    assert.strictEqual(readExifOrientation(tiff), 8)
    assert.strictEqual(readExifOrientation(null), 1)
    assert.strictEqual(readExifOrientation(new Uint8Array([ 1, 2, 3, 4, 5, 6, 7, 8 ])), 1)
  } ],
  [ 'orientations-undo-each-other', () => {
    const image = { width: 3, height: 2, data: new Uint8Array([ 1, 2, 3, 4, 5, 6 ]) }
    assert.deepStrictEqual([ ...orientGrayscale(image, 6).data ], [ 4, 1, 5, 2, 6, 3 ])
    assert.deepStrictEqual(orientGrayscale(orientGrayscale(image, 6), 8), image)
    assert.deepStrictEqual(orientGrayscale(orientGrayscale(image, 3), 3), image)
    assert.strictEqual(orientGrayscale(image, 1), image)
  } ],
  [ 'pdf-pages-drawn-at-their-dpi', async () => {
    const pdfjs = fakePdfjs(3)
    const done = []
    const images = await renderPdfPagesToGrayscale(new Uint8Array(4), {
      pdfjs, dpi: 100, pages: [ 3, 1 ], createCanvas: fakeCanvas, onPage: (number) => done.push(number)
    })
    assert.deepStrictEqual(images.map(({ width, height, data }) => [ width, height, data[0] ]), [ [ 200, 300, 30 ], [ 200, 300, 10 ] ])
    assert.deepStrictEqual(done, [ 3, 1 ])
    assert.ok(pdfjs.destroyed.value)
    await rejects(() => renderPdfPagesToGrayscale(new Uint8Array(4), { pdfjs, pages: [ 4 ], createCanvas: fakeCanvas }), /no page 4/)
    await rejects(() => renderPdfPagesToGrayscale(new Uint8Array(4)), /needs pdf\.js/)
    await rejects(() => renderPdfPagesToGrayscale(new Uint8Array(4), { pdfjs }), /needs a canvas/)
  } ],
  [ 'deskew-finds-the-angle-of-the-staff-lines', () => {
    for (const degrees of [ 2, -3.3, 0.6 ]) {
      const { image, quarterTurns, skew } = correctPageOrientation(drawStaffPage({ degrees }))
      assert.strictEqual(quarterTurns, 0)
      assert.ok(Math.abs(skew - degrees) <= 0.1, `found ${skew}° for ${degrees}°`)
      assert.ok(Math.abs(lineAngleOf(image)) <= 0.1, `still ${lineAngleOf(image)}° after straightening ${degrees}°`)
    }
  } ],
  [ 'level-and-blank-pages-are-left-alone', () => {
    const level = drawStaffPage()
    assert.strictEqual(correctPageOrientation(level).image, level)
    const blank = { width: 50, height: 40, data: new Uint8Array(2000).fill(255) }
    assert.deepStrictEqual(correctPageOrientation(blank), { image: blank, quarterTurns: 0, skew: 0 })
  } ],
  [ 'sideways-page-is-turned', () => {
    for (const degrees of [ 0, 1.5 ]) {
      const page = drawStaffPage({ degrees })
      const sideways = orientGrayscale(page, 8)
      const { image, quarterTurns, skew } = correctPageOrientation(sideways)
      assert.strictEqual(quarterTurns, 1)
      assert.strictEqual(image.width > image.height, page.width > page.height)
      assert.ok(Math.abs(lineAngleOf(image)) <= 0.1, `still ${lineAngleOf(image)}° after turning a page at ${degrees}° (skew ${skew})`)
    }
  } ],
  [ 'uneven-light-is-flattened', () => {
    // Darker to the right, and darker still towards the top left corner, as a phone's shadow falls.
    const light = (x, y) => 1 - 0.5 * x / 600 - 0.3 * Math.max(0, 1 - Math.hypot(x, y) / 300)
    const page = drawStaffPage({ light })
    const clean = drawStaffPage()
    const flat = flattenIllumination(page)
    let paper = 0
    let paperCount = 0
    let darkestPaper = 255
    let lightestInk = 0
    for (let index = 0; index < clean.data.length; index++) {
      if (clean.data[index] === 255) {
        paper += flat.data[index]
        paperCount++
        darkestPaper = Math.min(darkestPaper, flat.data[index])
      } else {
        lightestInk = Math.max(lightestInk, flat.data[index])
      }
    }
    assert.ok(paper / paperCount > 250, `paper is ${(paper / paperCount).toFixed(1)} on average`)
    assert.ok(darkestPaper > 200, `the darkest paper is ${darkestPaper}`)
    assert.ok(lightestInk < 60, `the lightest ink is ${lightestInk}`)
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
  } ],
  [ 'recognition-needs-models-and-pdfjs-for-pdf', async () => {
    const png = new Uint8Array([ 137, 80, 78, 71, 13, 10, 26, 10 ])
    await rejects(() => translateImageToMsq(png, {}), /setupOmrModels/)
    const pdf = new TextEncoder().encode('%PDF-1.4\n')
    await rejects(() => translateImagesToMsqPages([ pdf ], { omrModels: { models: {}, meta: {} } }), /pdf\.js/)
    const aborted = new AbortController()
    aborted.abort(new Error('stopped'))
    await rejects(() => translateImageToMsq(png, { omrModels: { models: {}, meta: {} }, signal: aborted.signal }), /stopped/)
  } ],
  [ 'runtime-files-under-their-saved-names', () => {
    assert.deepStrictEqual(onnxRuntimeFiles('/omr-model/onnxruntime-web'), {
      module: '/omr-model/onnxruntime-web/ort.wasm.min.js',
      wasmPaths: {
        mjs: '/omr-model/onnxruntime-web/ort-wasm-simd-threaded.js',
        wasm: '/omr-model/onnxruntime-web/ort-wasm-simd-threaded.wasm'
      }
    })
  } ],
  [ 'msq-omr-command-line', () => {
    const options = parseOmrArgs([ 'scans/page-1.png', 'scans/page-2.jpg', '--out=build', '--photo', '--all-pages' ])
    assert.deepStrictEqual(
      [ options.pictures, options.out, options.name, options.model, options.photo, options.allPages, options.diagnostics ],
      [ [ 'scans/page-1.png', 'scans/page-2.jpg' ], 'build', 'page-1', '2m', true, true, false ]
    )
    assert.deepStrictEqual([ options.text, parseOmrArgs([ 'a.png', '--no-text' ]).text ], [ true, false ], 'words are read unless --no-text')
    assert.strictEqual(parseOmrArgs([ '--help' ]).mode, 'help')
    assert.throws(() => parseOmrArgs([], { interactive: false }), /at least one picture/)
    // in a terminal, no pictures means questions, with the flags given kept
    assert.deepStrictEqual(parseOmrArgs([ '--models', 'm', '-q' ], { interactive: true }), { mode: 'interactive', modelDir: 'm', quiet: true })
    assert.throws(() => parseOmrArgs([ 'a.png', '--model', '5m' ]), /2m or 28m/)
    assert.throws(() => parseOmrArgs([ 'a.png', '--svg' ]), /unknown option/)
  } ],
  [ 'octaves-msq-cannot-write-are-moved-into-range', () => {
    const unit = {
      notes: [ { noteName: 'b', octaveNumber: '-1', id: 0 }, { noteName: 'd', octaveNumber: '4', id: 1 }, { noteName: 'c', octaveNumber: '10', id: 2 } ],
      keysParams: [ { noteName: 'b', octaveNumber: '-1', keyType: 'flatKey', id: 0 } ]
    }
    assert.strictEqual(keepOctavesWritable(unit), 2)
    assert.deepStrictEqual(unit.notes.map((note) => note.octaveNumber), [ '1', '4', '9' ])
    assert.strictEqual(unit.keysParams[0].octaveNumber, '1')
    assert.strictEqual(keepOctavesWritable(unit), 0)
  } ],
  [ 'benchmark-edit-distance', () => {
    assert.strictEqual(editDistance([], []), 0)
    assert.strictEqual(editDistance([ 1, 2, 3 ], []), 3)
    assert.strictEqual(editDistance([ 'k', 'i', 't', 't', 'e', 'n' ], [ 's', 'i', 't', 't', 'i', 'n', 'g' ]), 3)
  } ],
  [ 'benchmark-notes-as-written-by-measure', () => {
    const notesOf = (pageText) => {
      const { pageSchema, midiSettings, errors } = generateIntermediateStructuresForSinglePage({ pageText })
      assert.deepStrictEqual(errors, [])
      return notesOfPageSchema(pageSchema, midiSettings).map(({ pitch, measure, onset }) => `${measure}:${pitch}@${onset}`)
    }
    // the key, an accidental carried through the measure, a rest, staccato and a grace unit
    assert.deepStrictEqual(
      notesOf('measure\ntreble clef\nkey signature is g major\ntime signature is 3:4\n1/4 f4, with staccato\n1/4 c5, with sharp key\n1/16 d5, is grace\n1/4 c5\n\nmeasure\n1/4 rest\n1/2 f4'),
      [ '0:66@0', '0:73@1', '0:73@2', '1:66@1' ]
    )
    // a voice read short by an eighth: the next measure still starts on time
    assert.deepStrictEqual(
      notesOf('measure\ntreble clef\ntime signature is 2:4\n1/4 c5\n1/8 d5\n\nmeasure\n1/2 e5'),
      [ '0:72@0', '0:74@1', '1:76@0' ]
    )
  } ],
  [ 'benchmark-notes-printed-not-played', () => {
    const notesOf = (pageText) => notesOfPageSchema(generateIntermediateStructuresForSinglePage({ pageText }).pageSchema)
      .map(({ pitch, measure, onset }) => `${measure}:${pitch}@${onset}`)
    // a measure that only declares the staves isn't counted
    assert.deepStrictEqual(notesOf('measure\ntreble clef\n\nmeasure\n1/4 c5 d5'), [ '0:72@0', '0:74@1' ])
    // a breath mark doesn't move what comes after, an arpeggio doesn't roll, a tremolo is one note
    assert.deepStrictEqual(notesOf('measure\ntreble clef\n1/4 c5\n1/4 d5 with breath comma before'), [ '0:72@0', '0:74@1' ])
    assert.deepStrictEqual(notesOf('measure\ntreble clef\n1/4 chord is arpeggiated\nc e g'), [ '0:60@0', '0:64@0', '0:67@0' ])
    assert.deepStrictEqual(notesOf('measure\ntreble clef\n1/2 c5 with tremolo'), [ '0:72@0' ])
  } ],
  [ 'chords-with-a-second-read-as-two-notes', () => {
    const event = (id, x, notes, onset = null, type = 'quarter') => ({ id, kind: 'note', type, dots: 0, tuplet: null, grace: null, copied: false, x, onset, notes: notes.map(([ step, octave, alter = 0 ]) => ({ step, octave, alter })), marks: [] })
    const gap = (id) => ({ id, kind: 'gap', notes: [], marks: [] })
    // the join: the second event's notes go into the first, the gaps between them go
    const reading = { splitChords: [ [ 1, 2 ] ], measures: [ { staves: [ { voices: [ { events: [ event(1, 100, [ [ 'C', 4 ], [ 'E', 4 ] ]), gap(9), event(2, 112, [ [ 'D', 4 ], [ 'E', 4 ] ]), event(3, 140, [ [ 'A', 4 ] ]) ] } ] } ] } ] }
    assert.strictEqual(joinSplitChords(reading), 1)
    assert.deepStrictEqual(reading.measures[0].staves[0].voices[0].events.map((one) => [ one.id, one.notes.map((note) => note.step).join('') ]), [ [ 1, 'CED' ], [ 3, 'A' ] ])
    assert.strictEqual(joinSplitChords({ measures: [] }), 0)
    // the finder: heads a head's width apart with a second between them, and
    // one stem by them (x 100) or two (x 200)
    const image = createGrayscaleImage(300, 200)
    image.data.fill(255)
    for (let y = 40; y <= 120; y++) {
      image.data[y * 300 + 106] = 0
      image.data[y * 300 + 196] = 0
      image.data[y * 300 + 208] = 0
    }
    const rd = { layout: { sp: 10, staves: [ { system: 0, x0: 20, x1: 280, y0: 80, y1: 120 } ] } }
    const page = { measures: [ { staves: [ { voices: [ { events: [ event(1, 100, [ [ 'C', 5 ] ]), event(2, 112, [ [ 'D', 5 ] ]), event(3, 190, [ [ 'C', 5 ] ]), event(4, 202, [ [ 'D', 5 ] ]) ] } ] } ] } ] }
    const placed = { events: [ 1, 2, 3, 4 ].map((id) => ({ id, measure: 0, stave: 0, staff: 0 })) }
    assert.deepStrictEqual(findSplitChords(image, rd, page, placed), [ [ 1, 2 ] ])
  } ],
  [ 'beamed-groups-across-staves-follow-each-other', () => {
    const note = (id, duration = '1/4') => ({ id, kind: 'note', duration, notes: [], beams: [], marks: [] })
    const gap = (id, duration) => ({ id, kind: 'gap', duration, notes: [], beams: [], marks: [] })
    // four sixteenths above, then four below, which the reader started an eighth early
    const reading = {
      crossStaveBeams: [ [ 1, 2, 3, 4, 5, 6, 7, 8 ] ],
      measures: [ {
        staves: [
          { voices: [ { events: [ note(1), note(2), note(3), note(4), gap(20, '1') ] } ] },
          { voices: [ { events: [ gap(21, '1/2'), note(5), note(6), note(7), note(8) ] } ] }
        ]
      } ]
    }
    assert.strictEqual(alignCrossStaveBeams(reading), 1)
    assert.deepStrictEqual(reading.measures[0].staves[1].voices[0].events.map((event) => `${event.id}:${event.duration}`), [ '21:1', '5:1/4', '6:1/4', '7:1/4', '8:1/4' ])
    // no gap before it: one is added
    const noGap = { crossStaveBeams: [ [ 1, 5 ] ], measures: [ { staves: [ { voices: [ { events: [ note(1) ] } ] }, { voices: [ { events: [ note(5) ] } ] } ] } ] }
    assert.strictEqual(alignCrossStaveBeams(noGap), 1)
    assert.deepStrictEqual(noGap.measures[0].staves[1].voices[0].events.map((event) => `${event.kind}:${event.duration}`), [ 'gap:1/4', 'note:1/4' ])
    assert.strictEqual(alignCrossStaveBeams({ measures: [] }), 0)
  } ],
  [ 'a-note-centred-in-its-measure-gets-a-voice-of-its-own', () => {
    const event = (id, x, duration, kind = 'note') => ({ id, kind, x, duration, onset: null, notes: [], beams: [], marks: [] })
    const measureWith = (events) => ({ length: '8', staves: [ { time: '4/2', timeShown: false, voices: [ { events } ] } ] })
    // a whole note between quarters, taking no room of its own
    const centred = { measures: [ measureWith([ event(1, 10, '1'), event(2, 20, '1'), event(3, 26, '4'), event(4, 30, '1'), event(5, 40, '1') ]) ] }
    assert.strictEqual(separateCentredNotes(centred), 1)
    const stave = centred.measures[0].staves[0]
    assert.deepStrictEqual(stave.voices.map((voice) => voice.events.map((one) => one.id)), [ [ 1, 2, 4, 5 ], [ 3 ] ])
    assert.strictEqual(stave.voices[1].events[0].centred, true)
    assert.deepStrictEqual([ centred.measures[0].length, stave.time ], [ '4', '4/4' ])
    // a whole note that takes its room is one of the voice's notes
    assert.strictEqual(separateCentredNotes({ measures: [ measureWith([ event(1, 10, '1'), event(2, 20, '1'), event(3, 30, '4'), event(4, 70, '1'), event(5, 80, '1') ]) ] }), 0)
  } ],
  [ 'time-after-a-grace-note-is-taken-out', () => {
    const reading = {
      measures: [ {
        length: '3',
        staves: [ {
          time: '3/4',
          timeShown: false,
          voices: [ {
            events: [
              { id: 1, kind: 'note', grace: 'appoggiatura', duration: '0', notes: [], marks: [] },
              { id: 2, kind: 'gap', duration: '1/2', notes: [], marks: [] },
              { id: 3, kind: 'note', grace: null, duration: '1', notes: [], marks: [] },
              { id: 4, kind: 'note', grace: null, duration: '1', notes: [], marks: [] }
            ]
          } ]
        } ]
      } ]
    }
    assert.strictEqual(dropGraceGaps(reading), 1)
    assert.deepStrictEqual(reading.measures[0].staves[0].voices[0].events.map((event) => event.id), [ 1, 3, 4 ])
    assert.deepStrictEqual([ reading.measures[0].length, reading.measures[0].staves[0].time ], [ '2', '2/4' ])
    assert.deepStrictEqual([ meterOfLength({ n: 3, d: 1 }), meterOfLength({ n: 3, d: 2 }), meterOfLength({ n: 1, d: 3 }) ], [ '3/4', '3/8', null ])
  } ],
  [ 'a-beamed-group-across-staves-is-written-as-one', () => {
    const note = (id, duration = '1/4') => ({ id, kind: 'note', duration, notes: [ { id } ], beams: [ { level: 1, value: 'continue' } ], marks: [] })
    const gap = (id, duration) => ({ id, kind: 'gap', duration, notes: [], beams: [], marks: [] })
    const reading = {
      crossStaveBeams: [ [ 1, 2, 5, 6 ] ],
      measures: [ {
        staves: [
          { voices: [ { events: [ note(1), note(2), gap(20, '1/2') ] } ] },
          { voices: [ { events: [ gap(21, '1/2'), note(5), note(6) ] } ] }
        ]
      } ]
    }
    assert.strictEqual(mergeCrossStaveBeams(reading), 1)
    const [ upper, lower ] = reading.measures[0].staves.map((stave) => stave.voices[0].events)
    assert.deepStrictEqual(upper.map((event) => event.id), [ 1, 2, 5, 6 ])
    assert.deepStrictEqual(lower.map((event) => `${event.kind}:${event.duration}`), [ 'gap:1' ])
    assert.deepStrictEqual(upper.map((event) => event.beams[0].value), [ 'begin', 'continue', 'continue', 'end' ])
    assert.deepStrictEqual(upper.map((event) => event.notes[0].stave || null), [ null, null, 'next', 'next' ])
    // a note of the voice where the other stave's note would go: left as two groups
    const blocked = {
      crossStaveBeams: [ [ 1, 5 ] ],
      measures: [ { staves: [ { voices: [ { events: [ note(1), note(2) ] } ] }, { voices: [ { events: [ gap(21, '1/4'), note(5) ] } ] } ] } ]
    }
    assert.strictEqual(mergeCrossStaveBeams(blocked), 0)
    assert.strictEqual(mergeCrossStaveBeams({ measures: [] }), 0)
  } ],
  [ 'a-key-signature-inside-a-measure', () => {
    const stave = { voices: [ { events: [ { id: 1, kind: 'note', x: 10 }, { id: 2, kind: 'note', x: 50 } ] } ] }
    const directions = createDirections({ dirs: [ [ 30, 'key', 1, null ] ], voices: [] }, stave)
    assert.deepStrictEqual(directions, [ { kind: 'key', key: 1, beforeEvent: 2 } ])
    const unit = {}
    applyDirections({ clef: 'G2', key: 6, directions }, {}, { unitOfEvent: new Map([ [ 2, { unit, voiceUnits: [ unit ] } ] ]) })
    assert.strictEqual(unit.keySignatureBefore.split('|')[0], 'g major')
    // the key already in force is not written again
    const same = {}
    applyDirections({ clef: 'G2', key: 1, directions }, {}, { unitOfEvent: new Map([ [ 2, { unit: same, voiceUnits: [ same ] } ] ]) })
    assert.strictEqual(same.keySignatureBefore, undefined)
  } ],
  [ 'digits-over-neighbouring-or-every-other-note-are-fingerings', () => {
    // staff space 10; six sixteenths, unbeamed as the detector may see them
    const box = (cls, x, y, w, h) => ({ cls, conf: 0.9, xyxy: [ x - w / 2, y - h / 2, x + w / 2, y + h / 2 ] })
    const notes = [ 100, 120, 140, 160, 180, 200 ].map((x, index) => box('note_16th', x, 150 + (index % 2) * 15, 10, 8))
    const measure = box('measure', 150, 160, 200, 40)
    // 5 · 4 · 3 over the first, third and fifth, following them down: fingerings
    const fingered = [ ...notes, measure, box('tupletNum', 100, 110, 5, 7), box('tupletNum', 140, 104, 5, 7), box('tupletNum', 180, 125, 5, 7) ]
    assert.deepStrictEqual([ ...fingeringRows(fingered) ].sort(), [ 7, 8, 9 ])
    // a "3" over the second and the fifth, two triplets: tuplet numbers
    const triplets = [ ...notes, measure, box('tupletNum', 120, 110, 5, 7), box('tupletNum', 180, 110, 5, 7) ]
    assert.deepStrictEqual([ ...fingeringRows(triplets) ], [])
    // two digits a note apart are not a row
    assert.deepStrictEqual([ ...fingeringRows(fingered.slice(0, 9)) ], [])
    // two over neighbouring notes are: 2 · 1 over the first and the second
    const pair = [ ...notes, measure, box('tupletNum', 100, 110, 5, 7), box('tupletNum', 120, 112, 5, 7) ]
    assert.deepStrictEqual([ ...fingeringRows(pair) ].sort(), [ 7, 8 ])
  } ],
  [ 'a-dynamic-goes-on-the-nearest-note-that-has-none', () => {
    const stave = { voices: [ { events: [ { id: 0, kind: 'note', x: 10 }, { id: 1, kind: 'note', x: 50 }, { id: 2, kind: 'rest', x: 90 } ] } ] }
    // "p" over the first note; "f" and "sf" both nearest the second, between it and the rest
    const directions = createDirections({ dirs: [ [ 64, 'dyn', 'sf', true ], [ 8, 'dyn', 'p', false ], [ 58, 'dyn', 'f', true ] ], voices: [] }, stave)
    assert.deepStrictEqual(directions.map(({ value, atEvent }) => [ value, atEvent ]), [ [ 'p', 0 ], [ 'f', 1 ], [ 'sf', 2 ] ])
    // the page's first event has id 0: its dynamic is kept
    const units = [ {}, {}, {} ]
    applyDirections({ clef: 'G2', key: 0, directions }, {}, { unitOfEvent: new Map(units.map((unit, id) => [ id, { unit, voiceUnits: units } ])) })
    assert.deepStrictEqual(units.map((unit) => unit.articulationParams[0].textValue), [ 'p', 'f', 'sf' ])
    assert.strictEqual(units[0].articulationParams[0].direction, 'up')
  } ],
  [ 'treble-clefs-with-an-8-or-a-15-the-detector-missed', () => {
    // one stave, sp 15, lines from 100 to 160, three clefs 20 px wide
    const image = createGrayscaleImage(240, 260)
    image.data.fill(255)
    const ink = (x0, x1, y0, y1) => {
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          image.data[y * 240 + x] = 0
        }
      }
    }
    for (const y of [ 100, 115, 130, 145, 160 ]) {
      ink(0, 239, y, y)
    }
    ink(20, 40, 72, 187) // plain: 1.9 sp above, 1.8 below
    ink(80, 100, 72, 187)
    ink(86, 94, 62, 71) // an 8 above: 0.6 sp wide
    ink(140, 160, 72, 187)
    ink(142, 158, 188, 196) // a 15 below: over 1 sp wide
    const clef = (i, x0, bar) => ({ i, staff: 0, bar, box: [ x0, 72, x0 + 20, 187 ] })
    const tok = new Map([ 1, 2, 3 ].map((i) => [ i, { cls: { v: 'clef_G2' }, real: { p: 1 } } ]))
    for (const bar of [ 90, 91, 92 ]) {
      tok.set(bar, { clef: { v: 'G2' } })
    }
    const rd = { tok, layout: { syms: [ clef(1, 20, 0), clef(2, 80, 1), clef(3, 140, 2) ], staves: [ { sp: 15, y0: 100, y1: 160, bars: [ 90, 91, 92 ] } ] } }
    assert.strictEqual(findClefOctaves(rd, image), 2)
    assert.deepStrictEqual([ 1, 2, 3 ].map((i) => tok.get(i).cls.v), [ 'clef_G2', 'clef_G2_8a', 'clef_G2_15b' ])
    assert.deepStrictEqual([ 90, 91, 92 ].map((bar) => tok.get(bar).clef.v), [ 'G2', 'G2_8a', 'G2_15b' ])
    // text running into the clef, on past it, is not a numeral
    ink(200, 220, 72, 187)
    ink(204, 235, 62, 71)
    tok.set(4, { cls: { v: 'clef_G2' }, real: { p: 1 } })
    assert.strictEqual(findClefOctaves({ ...rd, layout: { ...rd.layout, syms: [ clef(4, 200, 0) ] } }, image), 0)
    // a small page is left as it is
    rd.layout.staves[0].sp = 5
    tok.get(1).cls.v = 'clef_G2'
    assert.strictEqual(findClefOctaves({ ...rd, layout: { ...rd.layout, syms: [ clef(1, 20, 0) ] } }, image), 0)
  } ],
  [ 'grace-notes-drawn-small', () => {
    const head = (i, staff, height) => ({ i, staff, box: [ i * 30, 100, i * 30 + 20, 100 + height ] })
    const syms = [ head(1, 0, 20), head(2, 0, 20), head(3, 0, 21), head(4, 0, 14), head(5, 0, 15), head(6, 1, 20), head(7, 1, 19), head(8, 1, 21) ]
    const tok = new Map(syms.map((symbol) => [ symbol.i, { cls: { v: 'note_quarter' }, real: { p: 1 }, grace: { v: 'none' } } ]))
    const rd = { tok, layout: { syms, staves: [ { sp: 17 }, { sp: 17 } ] } }
    assert.strictEqual(findGraceHeads(rd), 2)
    assert.deepStrictEqual(syms.map((symbol) => tok.get(symbol.i).grace.v), [ 'none', 'none', 'none', 'acc', 'acc', 'none', 'none', 'none' ])
  } ],
  [ 'a-stem-across-the-system-is-not-a-bar-line', () => {
    const mask = { width: 40, height: 260, data: new Uint8Array(40 * 260) }
    const line = (x, y0, y1) => {
      for (let y = y0; y <= y1; y++) {
        mask.data[y * 40 + x] = 1
      }
    }
    line(10, 50, 200) // a bar line: from the top line to the bottom one
    line(20, 35, 215) // a stem: on past both
    const staves = [ { y0: 50, y1: 100 }, { y0: 150, y1: 200 } ]
    assert.strictEqual(runsPastSystem(mask, staves, 10, 10, 10), false)
    assert.strictEqual(runsPastSystem(mask, staves, 20, 20, 10), true)
    assert.strictEqual(runsPastSystem(mask, staves, 30, 30, 10), false)
  } ],
  [ 'benchmark-similes-written-out', () => {
    const notesOf = (pageText) => notesOfPageSchema(generateIntermediateStructuresForSinglePage({ pageText }).pageSchema)
      .map(({ pitch, measure, onset }) => `${measure}:${pitch}@${onset}`)
    assert.deepStrictEqual(
      notesOf('measure\ntreble clef\n1/2 c5 d5\n\nmeasure with simile of previous measure 2 times\n\nmeasure\n\nmeasure\n1 e5'),
      [ '0:72@0', '0:74@2', '1:72@0', '1:74@2', '2:72@0', '2:74@2', '3:76@0' ]
    )
  } ],
  [ 'page-line-width-fits-the-widest-line-msq-draws', async () => {
    const fontSources = await setupFonts()
    const fontNames = supportedFontNamesFrom(fontSources)
    const sixteenths = Array.from({ length: 4 }, () => '\nmeasure\nstave\nvoice\n1/16 c d e f g a b c5 d5 e5 f5 g5 a5 b5 c6 d6').join('\n')
    const text = `page line width is 300\n${sixteenths}\n`
    const { pageSchema, customStyles } = generateIntermediateStructuresForSinglePage({ pageText: text, supportedFontNames: fontNames })
    const fitted = fitPageLineWidth(pageSchema, customStyles, fontSources)
    assert.ok(Number(fitted.pageLineMaxWidth) > 300, `the line is wider than 300: ${fitted.pageLineMaxWidth}`)
    // fitted once, it fits: the same styles back
    assert.strictEqual(fitPageLineWidth(pageSchema, fitted, fontSources), fitted)
    // a page that fits is left as it is
    const wide = { ...customStyles, pageLineMaxWidth: '5000' }
    assert.strictEqual(fitPageLineWidth(pageSchema, wide, fontSources), wide)
    // the text, written again with the width only
    const fittedText = fitPageLineWidthsOfText(text, fontSources, fontNames)
    assert.ok(fittedText.includes(`page line width is ${fitted.pageLineMaxWidth}`), fittedText.slice(0, 80))
    assert.strictEqual(fitPageLineWidthsOfText(fittedText, fontSources, fontNames), fittedText)
  } ],
  [ 'a-measure-after-new-line-keeps-the-line-settings-it-changes', () => {
    const measures = (pageText) => generateIntermediateStructuresForSinglePage({ pageText }).pageSchema.measuresParams
    const text = 'measure\nkey signature is c major for each line\ntime signature is 4:4 for each line\nstave\nvoice\n1 c\n\nnew line\n\nmeasure\ntime signature is 3:4\nkey signature is d major\nstave\nvoice\n1/2 d e'
    const read = measures(text)
    assert.strictEqual(read.length, 2, 'the second line has one measure, not an empty one before it')
    assert.strictEqual(read[1].keySignatureName.split('|')[0], 'd major')
    assert.strictEqual(read[1].timeSignatureParams.numerator, '3')
    // once its music starts, a key opens a new measure, as before
    const afterMusic = measures('measure\nkey signature is c major for each line\nstave\nvoice\n1 c\n\nnew line\nstave\nvoice\n1 d\nkey signature is d major\nstave\nvoice\n1 e')
    assert.strictEqual(afterMusic.length, 3)
  } ],
  [ 'benchmark-note-error-rates', () => {
    const printed = [ { pitch: 60, measure: 0, onset: 0 }, { pitch: 62, measure: 0, onset: 1 }, { pitch: 64, measure: 1, onset: 0 } ]
    assert.deepStrictEqual(compareNotes(printed, printed), {
      printedNotes: 3, printedTokens: 4, readNotes: 3, pitchErrors: 0, noteErrors: 0, pitchErrorRate: 0, noteErrorRate: 0
    })
    // the right pitch at the wrong time is a note error, not a pitch error
    const late = compareNotes(printed, [ printed[0], { pitch: 62, measure: 0, onset: 1.5 }, printed[2] ])
    assert.deepStrictEqual([ late.pitchErrors, late.noteErrors ], [ 0, 1 ])
    // a measure missed costs its notes and its bar line only
    const missed = compareNotes(printed, [ { pitch: 64, measure: 0, onset: 0 } ])
    assert.deepStrictEqual([ missed.pitchErrors, missed.noteErrors, missed.noteErrorRate ], [ 2, 3, 3 / 4 ])
  } ]
]

export default UNIT_CASES
