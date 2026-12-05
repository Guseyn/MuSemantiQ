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
      texts.lyrics.map(({ event, text, dashAfter }) => [ event, text, dashAfter ]).sort((one, other) => one[0] - other[0]),
      [ [ 10, 'Glo', true ], [ 11, 'ri', true ], [ 12, 'a', false ] ],
      '"Glo-ri" is two syllables, "-a" continues them, and "Sing" below "Glo" is a second verse'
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
    assert.deepStrictEqual(texts, { title: null, subtitle: null, leftSubtitle: null, rightSubtitle: null, instruments: [], tempos: [], labels: [], lyrics: [] })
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
  } ]
]

export default TEXT_CASES
