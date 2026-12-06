'use strict'

/**
 * The small cases of reading printed words (src/omr/text), run with the other
 * unit cases: where each line of words goes, on a page made up for it, so
 * they need neither the models nor tesseract. The words of real pages are
 * checked against texts/expected/ by the suite when tesseract is there, and
 * measured by the benchmark.
 */

import assert from 'assert'

import placeTextOfPage from '#msq/omr/text/placeTextOfPage.js'
import prepareImageForText from '#msq/omr/text/prepareImageForText.js'
import readMultiRestCounts from '#msq/omr/text/readMultiRestCounts.js'
import readMetronomeMarks from '#msq/omr/text/readMetronomeMarks.js'
import dropFingeredTuplets from '#msq/omr/pageSchema/dropFingeredTuplets.js'

// one system: a part of two staves, four notes on each, one measure
const LAYOUT = {
  sp: 10,
  width: 1000,
  staves: [
    { x0: 100, x1: 900, y0: 200, y1: 240, system: 0 },
    { x0: 100, x1: 900, y0: 300, y1: 340, system: 0 }
  ],
  syms: []
}
const READING = { measures: [ { system: 0 } ] }
const PLACED = {
  events: [
    ...[ 150, 250, 350, 450 ].map((x, index) => ({ id: index, measure: 0, stave: 0, staff: 0, x })),
    ...[ 150, 250, 350, 450 ].map((x, index) => ({ id: 10 + index, measure: 0, stave: 1, staff: 1, x }))
  ],
  staveOfStaff: new Map([ [ 0, { stave: 0, part: 0 } ], [ 1, { stave: 1, part: 0 } ] ])
}
const word = (text, box, confidence = 0.95) => ({ text, box, confidence })

const TEXT_CASES = [
  [ 'words-placed-by-where-they-are', () => {
    const lines = [
      [ word('Sonata', [ 400, 30, 600, 80 ]) ],
      [ word('Op.', [ 400, 90, 440, 105 ]), word('2,', [ 450, 90, 470, 105 ]), word('No.', [ 480, 90, 520, 105 ]), word('1', [ 530, 90, 540, 105 ]) ],
      [ word('L.', [ 700, 120, 720, 135 ]), word('Composer', [ 730, 120, 880, 135 ]) ],
      [ word('54', [ 20, 20, 60, 50 ], 0.9) ],
      [ word('Piano', [ 20, 260, 80, 280 ]) ],
      [ word('Allegro', [ 140, 165, 220, 185 ]) ],
      [ word('J', [ 600, 180, 610, 195 ], 0.7) ],
      [ word('dolce', [ 440, 250, 480, 262 ]) ],
      [ word('Glo-ri', [ 130, 350, 270, 362 ]) ],
      [ word('-a', [ 335, 350, 365, 362 ]) ],
      [ word('Sing', [ 135, 370, 175, 382 ]) ],
      [ word('now', [ 330, 376, 370, 388 ]) ],
      [ word('yes', [ 430, 378, 470, 390 ]) ],
      [ word('12', [ 480, 900, 500, 915 ]) ]
    ]
    const texts = placeTextOfPage(lines, LAYOUT, READING, PLACED)
    assert.deepStrictEqual(
      [ texts.title?.text, texts.subtitle?.text, texts.leftSubtitle, texts.rightSubtitle?.text ],
      [ 'Sonata', 'Op. 2, No. 1', null, 'L. Composer' ],
      'the tallest line in the middle is the title; a line of numbers is nothing'
    )
    assert.deepStrictEqual(texts.instruments.map(({ measure, firstStave, lastStave, text }) => [ measure, firstStave, lastStave, text ]), [ [ 0, 0, 1, 'Piano' ] ])
    assert.deepStrictEqual(texts.tempos.map(({ measure, text }) => [ measure, text ]), [ [ 0, 'Allegro' ] ])
    assert.deepStrictEqual(texts.labels.map(({ event, text, placement }) => [ event, text, placement ]), [ [ 3, 'dolce', 'below' ] ])
    assert.deepStrictEqual(
      texts.lyrics.map(({ event, text, dashAfter, verse }) => [ event, verse, text, dashAfter ]).sort((one, other) => one[0] - other[0] || one[1] - other[1]),
      [ [ 10, 1, 'Glo', true ], [ 10, 2, 'Sing', false ], [ 11, 1, 'ri', true ], [ 12, 1, 'a', false ], [ 12, 2, 'now', false ], [ 13, 2, 'yes', false ] ],
      '"Glo-ri" is two syllables and "-a" continues them; the row below is a second verse, and "yes", alone under its note, is in it by its height'
    )
  } ],
  // each on its own: a lone letter, what OCR made of a pedal mark, measure numbers, pencil
  [ 'words-that-are-not-text-are-left-out', () => {
    const lines = [
      [ word('a', [ 440, 250, 450, 262 ]) ],
      [ word('Red,', [ 300, 270, 340, 282 ], 0.77) ],
      [ word('A', [ 20, 190, 30, 205 ]), word('4', [ 35, 190, 45, 205 ]) ],
      [ word('Cow', [ 100, 20, 150, 40 ], 0.49) ],
      [ word('VO', [ 700, 20, 740, 40 ], 0.9) ],
      [ word('1', [ 145, 350, 155, 362 ]), word('A', [ 245, 350, 255, 362 ]) ]
    ]
    const texts = placeTextOfPage(lines, LAYOUT, READING, PLACED)
    assert.deepStrictEqual(texts, { title: null, subtitle: null, leftSubtitle: null, rightSubtitle: null, instruments: [], tempos: [], labels: [], lyrics: [], pedals: [], measureNumbers: null })
  } ],
  [ 'words-the-music-is-erased-and-the-page-enlarged-for', () => {
    const image = { width: 40, height: 20, data: new Uint8Array(40 * 20).fill(0) }
    const layout = { sp: 10, staves: [ { x0: 15, x1: 25, y0: 8, y1: 10 } ], syms: [ { cls: 'note_quarter', box: [ 0, 0, 4, 4 ] }, { cls: 'beam', box: [ 30, 0, 40, 20 ] } ] }
    const prepared = prepareImageForText(image, layout)
    assert.deepStrictEqual([ prepared.width, prepared.height, prepared.scale ], [ 120, 60, 3 ], 'a staff space of 10 px is enlarged three times')
    const at = (x, y) => prepared.data[(y * 3 + 1) * prepared.width + x * 3 + 1]
    assert.strictEqual(at(1, 1), 255, 'a note is erased')
    assert.strictEqual(at(20, 9), 255, 'a stave band is erased')
    assert.strictEqual(at(35, 10), 0, 'a beam is not: words can be in its box')
  } ],
  [ 'words-count-of-a-rest-of-several-measures', () => {
    // two staves, a rest of several measures on both in measure 0; ink above
    // the first stave only, a little left of the rest
    const image = { width: 300, height: 200, data: new Uint8Array(300 * 200).fill(240) }
    for (let y = 20; y < 30; y++) {
      image.data.fill(20, y * 300 + 95, y * 300 + 105)
    }
    const layout = { sp: 10, staves: [ { x0: 0, x1: 300, y0: 50, y1: 90 }, { x0: 0, x1: 300, y0: 130, y1: 170 } ], syms: [] }
    const reading = { measures: [ { staves: [ { multiRest: { count: null } }, { multiRest: { count: null } } ] }, { staves: [ { multiRest: null }, null ] } ] }
    const placed = { events: [ { id: 0, measure: 0, stave: 0, staff: 0, x: 100 }, { id: 1, measure: 0, stave: 1, staff: 1, x: 100 } ] }
    const crops = []
    const textReader = {
      readWords: (prepared, options) => {
        crops.push({ ...options, ink: prepared.data.includes(0), paper: prepared.data[prepared.width * 30 + 30] })
        return [ [ { text: '12', confidence: 0.9, box: [ 0, 0, 1, 1 ] }, { text: '3', confidence: 0.6, box: [ 0, 0, 1, 1 ] } ] ]
      }
    }
    assert.deepStrictEqual(readMultiRestCounts(image, layout, reading, placed, textReader), [ { measure: 0, count: 12, confidence: 0.9 } ], 'the surest number')
    assert.deepStrictEqual(crops, [ { digits: true, ink: true, paper: 255 } ], 'only the crop with ink is read, as digits, its gray paper made white')
  } ],
  [ 'words-metronome-marks-read-from-the-page', () => {
    // one line, as OCR joins marks over measures: "Lento (♩. = 72)", "𝅗𝅥 = 60", "♪ = 152"
    const width = 700
    const image = { width, height: 90, data: new Uint8Array(width * 90).fill(240) }
    const ink = (x0, y0, x1, y1) => {
      for (let y = y0; y < y1; y++) {
        image.data.fill(20, y * width + x0, y * width + x1)
      }
    }
    const head = (cx, cy, open) => {
      for (let y = cy - 5; y <= cy + 5; y++) {
        for (let x = cx - 7; x <= cx + 7; x++) {
          const inside = ((x - cx) / 7) ** 2 + ((y - cy) / 5) ** 2
          if (inside <= 1 && (!open || inside >= 0.35)) {
            image.data[y * width + x] = 20
          }
        }
      }
    }
    const note = (at, { open = false, flag = false, dot = false } = {}) => {
      head(at + 7, 62, open)
      ink(at + 12, 25, at + 15, 62) // the stem, up from the head's right side
      if (flag) {
        for (let i = 0; i < 12; i++) {
          ink(at + 15 + Math.floor(i * 0.7), 25 + i, at + 17 + Math.floor(i * 0.7), 26 + i)
        }
      }
      if (dot) {
        ink(at + 20, 60, at + 23, 63)
      }
    }
    const equalsAndDigits = (at) => {
      ink(at, 48, at + 18, 50)
      ink(at, 55, at + 18, 57)
      ink(at + 28, 40, at + 40, 62)
      ink(at + 44, 40, at + 56, 62)
    }
    ink(10, 35, 70, 60) // "Lento", a word OCR is sure of: not looked at
    note(88, { dot: true })
    equalsAndDigits(120)
    note(300, { open: true })
    equalsAndDigits(330)
    note(500, { flag: true })
    equalsAndDigits(540)
    const words = [
      { text: 'Lento', confidence: 0.95, box: [ 10, 35, 70, 60 ] },
      { text: '(J.', confidence: 0.3, box: [ 88, 25, 115, 67 ] },
      { text: '=72', confidence: 0.5, box: [ 120, 40, 176, 62 ] },
      { text: '60', confidence: 0.9, box: [ 358, 40, 386, 62 ] },
      { text: '152', confidence: 0.9, box: [ 568, 40, 596, 62 ] }
    ]
    const numbers = [ '72', '60', '152' ]
    const textReader = { readWords: (prepared, options) => options && options.digits ? [ [ { text: numbers.shift(), confidence: 0.9, box: [ 0, 0, 1, 1 ] } ] ] : [] }
    assert.deepStrictEqual(
      readMetronomeMarks(image, words, 10, textReader).map(({ text, note, dotted, perMinute }) => [ text, note, dotted, perMinute ]),
      [ [ 'Lento', 'quarter', true, 72 ], [ '', 'half', false, 60 ], [ '', 'eighth', false, 152 ] ]
    )
    assert.deepStrictEqual(readMetronomeMarks(image, [ { text: 'dolce', confidence: 0.9, box: [ 10, 35, 70, 60 ] } ], 10, textReader), [], 'no "=" and no number: not a mark')
  } ],
  [ 'a-metronome-mark-on-a-small-page', () => {
    // "♪ = 168" with the "=" blurred into one block, and digits that reading
    // them alone gives nothing for: the "=" and the number OCR read in the line
    const width = 200
    const image = { width, height: 60, data: new Uint8Array(width * 60).fill(240) }
    const ink = (x0, y0, x1, y1) => {
      for (let y = y0; y < y1; y++) {
        image.data.fill(20, y * width + x0, y * width + x1)
      }
    }
    // an eighth: a filled head, a stem up from its right side, a flag
    ink(20, 36, 30, 42)
    ink(28, 18, 30, 40)
    for (let i = 0; i < 8; i++) {
      ink(30 + Math.floor(i * 0.6), 18 + i, 32 + Math.floor(i * 0.6), 19 + i)
    }
    ink(42, 34, 48, 39) // the "=", one block
    ink(54, 30, 57, 42) // "1"
    ink(60, 30, 75, 42) // "68", touching
    // a note of the music below, not a digit
    ink(60, 52, 68, 58)
    const words = [
      { text: 'J', confidence: 0.8, box: [ 20, 18, 33, 42 ] },
      { text: '=', confidence: 0.84, box: [ 42, 34, 48, 39 ] },
      { text: '168', confidence: 0.84, box: [ 54, 30, 75, 42 ] }
    ]
    const textReader = { readWords: () => [] }
    assert.deepStrictEqual(
      readMetronomeMarks(image, words, 5, textReader).map(({ note, perMinute, confidence }) => [ note, perMinute, confidence ]),
      [ [ 'eighth', 168, 0.84 ] ]
    )
  } ],
  [ 'ped-read-as-a-word-is-a-pedal', () => {
    // "Ped." under the lower stave at its second note, released after its fourth
    const texts = placeTextOfPage([ [ word('Ped.', [ 240, 360, 280, 375 ]) ], [ word('*', [ 455, 360, 465, 375 ]) ] ], LAYOUT, READING, PLACED)
    assert.deepStrictEqual(texts.pedals.map(({ from, to }) => [ from, to ]), [ [ 11, 13 ] ])
    assert.deepStrictEqual(texts.labels, [], 'not a text label')
    // without a release: to the last event of its measure
    const alone = placeTextOfPage([ [ word('Ped.', [ 140, 360, 180, 375 ]) ] ], LAYOUT, READING, PLACED)
    assert.deepStrictEqual(alone.pedals.map(({ from, to }) => [ from, to ]), [ [ 10, 13 ] ])
  } ],
  [ 'numbers-before-measures-are-measure-numbers', () => {
    const layout = { ...LAYOUT, staves: [ { x0: 100, x1: 900, y0: 200, y1: 240, system: 0 }, { x0: 100, x1: 900, y0: 400, y1: 440, system: 1 } ] }
    const reading = { measures: [ { system: 0 }, { system: 0 }, { system: 1 } ], systems: [ { firstMeasure: 0, measureCount: 2 }, { firstMeasure: 2, measureCount: 1 } ] }
    const placed = {
      events: [
        ...[ 150, 250 ].map((x, index) => ({ id: index, measure: 0, stave: 0, staff: 0, x })),
        ...[ 550, 650 ].map((x, index) => ({ id: 2 + index, measure: 1, stave: 0, staff: 0, x })),
        ...[ 150, 250 ].map((x, index) => ({ id: 4 + index, measure: 2, stave: 0, staff: 1, x }))
      ],
      staveOfStaff: new Map([ [ 0, { stave: 0, part: 0 } ], [ 1, { stave: 0, part: 0 } ] ])
    }
    // the number of the second line's first measure, over its start
    const first = placeTextOfPage([ [ word('3', [ 105, 375, 115, 390 ]) ] ], layout, reading, placed)
    assert.deepStrictEqual(first.measureNumbers && [ first.measureNumbers.application, first.measureNumbers.direction, first.measureNumbers.first ], [ 'first', 'up', 1 ])
    // over a measure inside a line too: all of them; a page that starts at 17
    const all = placeTextOfPage([ [ word('18', [ 500, 175, 520, 190 ]) ], [ word('19', [ 105, 375, 125, 390 ]) ] ], layout, reading, placed)
    assert.deepStrictEqual([ all.measureNumbers.application, all.measureNumbers.first ], [ 'all', 17 ])
    // a digit over a note is not one: it is after the measure's first note
    assert.strictEqual(placeTextOfPage([ [ word('2', [ 245, 175, 255, 190 ]) ] ], layout, reading, placed).measureNumbers, null)
    // nor one on a fingering the detector found
    assert.strictEqual(placeTextOfPage([ [ word('3', [ 105, 375, 115, 390 ]) ] ], layout, reading, placed, [], [ { xyxy: [ 100, 370, 120, 392 ] } ]).measureNumbers, null)
  } ],
  [ 'a-tuplet-of-fingered-notes-is-plain-notes', () => {
    const tuplet = (bracket) => ({ actual: 3, normal: 2, bracket })
    const reading = {
      texts: { labels: [ 0, 1 ].map((event) => ({ event, text: `${event + 1}`, placement: 'above', fingering: true })) },
      measures: [ {
        staves: [ {
          voices: [ {
            events: [
              { id: 0, kind: 'note', duration: '1/3', onset: '0', tuplet: tuplet('start') },
              { id: 1, kind: 'note', duration: '1/3', onset: '1/3', tuplet: tuplet(null) },
              { id: 2, kind: 'note', duration: '1/3', onset: '2/3', tuplet: tuplet('stop') },
              { id: 3, kind: 'note', duration: '1/3', onset: '1', tuplet: tuplet('start') },
              { id: 4, kind: 'note', duration: '1/3', onset: '4/3', tuplet: tuplet(null) },
              { id: 5, kind: 'note', duration: '1/3', onset: '5/3', tuplet: tuplet('stop') }
            ]
          } ]
        } ]
      } ]
    }
    assert.strictEqual(dropFingeredTuplets(reading), 1)
    const events = reading.measures[0].staves[0].voices[0].events
    assert.deepStrictEqual(events.map((event) => [ event.duration, event.onset, Boolean(event.tuplet) ]), [
      [ '1/2', '0', false ], [ '1/2', '1/2', false ], [ '1/2', '1', false ],
      [ '1/3', '3/2', true ], [ '1/3', '11/6', true ], [ '1/3', '13/6', true ]
    ], 'two of three fingered: plain eighths; the next triplet starts later')
  } ]
]

export default TEXT_CASES
