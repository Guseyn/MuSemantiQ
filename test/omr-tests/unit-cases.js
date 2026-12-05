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
    assert.throws(() => parseOmrArgs([]), /at least one picture/)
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
