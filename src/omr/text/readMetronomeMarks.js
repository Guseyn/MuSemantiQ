'use strict'

/**
 * Reads the metronome marks, like "Allegro (♩ = 132)" or "𝅗𝅥 = 60", in a line
 * of words OCR read (`words`, in page pixels). OCR reads their letters and
 * numbers, but a note is a music symbol: OCR makes "J", "(=" or "G." of it,
 * or leaves it out with the "=", and the detector, trained on notes on
 * staves, doesn't find it at all. So the marks are read from the pixels
 * around the line (a line with a "=", or with a number of two or three
 * digits):
 *
 *   - they are made black and white (70 % of the way from the darkest pixel
 *     to the lightest: a thin stem, blurred on a scan, stays joined to its
 *     head) and cut into connected shapes; shapes inside the words OCR is
 *     sure of are not looked at, so a "d" or a "b" is never taken for a note;
 *   - each "=" is two flat shapes, one over the other: a mark. OCR joins
 *     marks over different measures into one line. On a small page the two
 *     bars blur into one block; then a "=" OCR read is the shapes under it;
 *   - the note is the nearest shape left of the "=" that is one: a stem with
 *     a head at its foot, the head filled (a quarter) or open (a half), with
 *     one or two flags on the stem (an eighth, a sixteenth), or an open oval
 *     without a stem (a whole); a small round shape after it is its dot;
 *   - the number is the shapes in a row right of the "=", level with it, up to the first
 *     taller one (a closing bracket, which reading digits alone takes for a
 *     "1"), read again by OCR as digits alone, enlarged like the words (`sp`
 *     is the staff space); when that reads nothing, the number OCR read over
 *     them in the line;
 *   - the tempo word is the words OCR is sure of left of the note, after the
 *     mark before.
 *
 * Only stems up, as metronome marks print them. Returns `[ { box, text, note,
 * dotted, perMinute, confidence } ]`, `confidence` the lowest of OCR's for the
 * word and the number.
 */

import prepareImageForText from '#msq/omr/text/prepareImageForText.js'

const MIN_WORD_CONFIDENCE = 0.85
const MIN_NUMBER_CONFIDENCE = 0.5
const MIN_CONTRAST = 64
const NOTE_OF_FLAGS = [ 'quarter', 'eighth', 'sixteenth' ]

export default function readMetronomeMarks (image, words, sp, textReader) {
  if (words.length === 0) {
    return []
  }
  const line = {
    words,
    text: words.map((word) => word.text).join(' '),
    box: [ Math.min(...words.map((word) => word.box[0])), Math.min(...words.map((word) => word.box[1])), Math.max(...words.map((word) => word.box[2])), Math.max(...words.map((word) => word.box[3])) ]
  }
  // a "=", or a number OCR read without the "=" before it
  if (!/=/.test(line.text) && !words.some((word) => /^\(?[0-9]{2,3}\)?$/.test(word.text))) {
    return []
  }
  const height = line.box[3] - line.box[1]
  // OCR can leave the note and the "=" out of the line, or end it at the "="
  const x0 = Math.max(0, Math.floor(line.box[0] - height * 4))
  const x1 = Math.min(image.width, Math.ceil(line.box[2] + height * 4))
  const y0 = Math.max(0, Math.floor(line.box[1] - height * 0.6))
  const y1 = Math.min(image.height, Math.ceil(line.box[3] + height * 0.3))
  const mask = blackAndWhite(image, x0, y0, x1, y1)
  if (!mask) {
    return []
  }
  const width = x1 - x0
  // words OCR is sure of, of two letters or more: "(J", what it made of a note, isn't one
  const sure = line.words.filter((word) => word.confidence >= MIN_WORD_CONFIDENCE && /^\(?\p{L}{2,}[\p{L}.]*$/u.test(word.text))
  const inWord = (shape) => sure.some((word) => {
    const cx = x0 + (shape.x0 + shape.x1) / 2
    return cx >= word.box[0] && cx <= word.box[2]
  })
  const shapes = connectedShapes(mask, width, y1 - y0).filter((shape) => !inWord(shape))
  const marks = []
  // every "=" of the line is a mark: OCR joins marks over different measures
  let from = -Infinity
  for (const equals of [ ...findEquals(shapes), ...equalsOcrRead(shapes, line.words, x0, y0, findEquals(shapes)) ].sort((one, other) => one.x0 - other.x0)) {
    if (equals.x0 < from) {
      continue
    }
    const left = shapes.filter((shape) => shape.x1 <= equals.x0 + 1 && shape.x0 >= from).sort((one, other) => other.x1 - one.x1)
    let note = null
    for (const shape of left) {
      note = noteOfShape(shape, mask, width)
      if (note) {
        const dot = left.some((other) => other !== shape && other.x0 >= shape.x1 - 1 && isDot(other, note.head))
        note = { ...note, dotted: dot }
        break
      }
    }
    const digits = digitsAfter(shapes, equals, height)
    if (!note || digits.length === 0) {
      continue
    }
    const end = digits[digits.length - 1].x1
    const number = readNumber(image, x0 + digits[0].x0 - 2, y0 + Math.min(...digits.map((shape) => shape.top)) - 2,
      x0 + end + 2, y0 + Math.max(...digits.map((shape) => shape.bottom)) + 2, sp, textReader) ||
      numberOcrRead(line.words, x0 + digits[0].x0, x0 + end)
    if (!number) {
      continue
    }
    const before = sure.filter((word) => word.box[2] <= x0 + note.x0 && word.box[0] >= x0 + from)
    marks.push({
      box: [ before.length ? before[0].box[0] : x0 + note.x0, line.box[1], x0 + end, line.box[3] ],
      text: before.map((word) => word.text.replace(/^\(/, '')).join(' '),
      note: note.name,
      dotted: note.dotted,
      perMinute: number.value,
      confidence: Math.min(number.confidence, ...before.map((word) => word.confidence))
    })
    from = end
  }
  return marks
}

// the digits after a "=": the shapes in a row right of it, up to the first
// taller one (a closing bracket, which reading digits alone takes for a "1")
function digitsAfter (shapes, equals, height) {
  const row = []
  const middle = (shape) => (shape.top + shape.bottom) / 2
  // level with the "=": a digit is taller than it and reaches over and under it
  const level = (shape) => shape.top < equals.bottom && shape.bottom > equals.top && Math.abs(middle(shape) - middle(equals)) < height * 0.6
  for (const shape of shapes.filter((shape) => shape.x0 >= equals.x1 && level(shape))
    .sort((one, other) => one.x0 - other.x0)) {
    const gap = shape.x0 - (row.length ? row[row.length - 1].x1 : equals.x1)
    if (gap > height * (row.length ? 0.6 : 1.5)) {
      break
    }
    row.push(shape)
  }
  const tall = (shape) => shape.bottom - shape.top
  const usual = row.map(tall).sort((one, other) => one - other)[Math.floor((row.length - 1) / 2)]
  const digits = []
  for (const shape of row) {
    if (tall(shape) > usual * 1.12) {
      break
    }
    digits.push(shape)
  }
  return digits
}

function blackAndWhite (image, x0, y0, x1, y1) {
  let darkest = 255
  let lightest = 0
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const value = image.data[y * image.width + x]
      darkest = Math.min(darkest, value)
      lightest = Math.max(lightest, value)
    }
  }
  if (lightest - darkest < MIN_CONTRAST) {
    return null
  }
  // nearer the paper than halfway: a thin stem, blurred, stays joined to its head
  const threshold = darkest + (lightest - darkest) * 0.7
  const mask = new Uint8Array((x1 - x0) * (y1 - y0))
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      mask[(y - y0) * (x1 - x0) + x - x0] = image.data[y * image.width + x] < threshold ? 1 : 0
    }
  }
  return mask
}

// each group of touching dark pixels, with its box and its pixels
function connectedShapes (mask, width, height) {
  const label = new Int32Array(mask.length).fill(-1)
  const shapes = []
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || label[start] !== -1) {
      continue
    }
    const shape = { x0: Infinity, top: Infinity, x1: -1, bottom: -1, pixels: [] }
    const stack = [ start ]
    label[start] = shapes.length
    while (stack.length > 0) {
      const at = stack.pop()
      const x = at % width
      const y = (at - x) / width
      shape.pixels.push(at)
      shape.x0 = Math.min(shape.x0, x)
      shape.x1 = Math.max(shape.x1, x + 1)
      shape.top = Math.min(shape.top, y)
      shape.bottom = Math.max(shape.bottom, y + 1)
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx
          const ny = y + dy
          const next = ny * width + nx
          if (nx >= 0 && ny >= 0 && nx < width && ny < height && mask[next] && label[next] === -1) {
            label[next] = shapes.length
            stack.push(next)
          }
        }
      }
    }
    shapes.push(shape)
  }
  return shapes
}

// every pair of flat shapes, one over the other, about as wide: "=", left to right
function findEquals (shapes) {
  const flat = shapes.filter((shape) => shape.x1 - shape.x0 >= 2.5 * (shape.bottom - shape.top))
  const found = []
  for (const one of flat) {
    for (const other of flat) {
      const overlap = Math.min(one.x1, other.x1) - Math.max(one.x0, other.x0)
      const gap = other.top - one.bottom
      if (other !== one && overlap >= 0.7 * Math.min(one.x1 - one.x0, other.x1 - other.x0) &&
        gap > 0 && gap < 2 * (one.x1 - one.x0)) {
        found.push({ x0: Math.min(one.x0, other.x0), x1: Math.max(one.x1, other.x1), top: one.top, bottom: other.bottom })
      }
    }
  }
  return found.sort((one, other) => one.x0 - other.x0)
}

// a "=" OCR read where the pixels show no two bars: on a small page the two
// bars blur into one block. The shapes whose middle is inside the word's box,
// unless a "=" was found there already
function equalsOcrRead (shapes, words, x0, y0, found) {
  const equals = []
  for (const word of words.filter((word) => word.text === '=' && word.confidence >= MIN_NUMBER_CONFIDENCE)) {
    const box = [ word.box[0] - x0, word.box[1] - y0, word.box[2] - x0, word.box[3] - y0 ]
    if (found.some((one) => one.x1 > box[0] && one.x0 < box[2])) {
      continue
    }
    const inside = shapes.filter((shape) => {
      const cx = (shape.x0 + shape.x1) / 2
      const cy = (shape.top + shape.bottom) / 2
      return cx >= box[0] - 1 && cx <= box[2] + 1 && cy >= box[1] - 1 && cy <= box[3] + 1
    })
    if (inside.length > 0) {
      equals.push({
        x0: Math.min(...inside.map((shape) => shape.x0)),
        x1: Math.max(...inside.map((shape) => shape.x1)),
        top: Math.min(...inside.map((shape) => shape.top)),
        bottom: Math.max(...inside.map((shape) => shape.bottom))
      })
    }
  }
  return equals
}

// the dark runs of one row (or column) of a shape, as [ start, end ) pairs
function runsOf (cells) {
  const runs = []
  let start = -1
  cells.forEach((dark, index) => {
    if (dark && start === -1) {
      start = index
    } else if (!dark && start !== -1) {
      runs.push([ start, index ])
      start = -1
    }
  })
  if (start !== -1) {
    runs.push([ start, cells.length ])
  }
  return runs
}

function noteOfShape (shape, mask, width) {
  const w = shape.x1 - shape.x0
  const h = shape.bottom - shape.top
  if (h < 6 || w < 4) {
    return null
  }
  const own = new Set(shape.pixels)
  const dark = (x, y) => own.has(y * width + x)
  const row = (y) => Array.from({ length: w }, (_, i) => dark(shape.x0 + i, y))
  const column = (x, from, to) => Array.from({ length: to - from }, (_, i) => dark(x, from + i))
  // a whole note: an open oval, wider than tall, no stem
  if (w >= 1.1 * h && w <= 2.2 * h) {
    return hasHole(shape, shape.top, shape.bottom, dark) ? { name: 'whole', x0: shape.x0, head: { top: shape.top, bottom: shape.bottom } } : null
  }
  // taller than wide, even with a flag beside the stem
  if (h < 1.3 * w) {
    return null
  }
  // the stem: the column dark over most of the upper half
  const upper = [ shape.top, shape.top + Math.round(h * 0.5) ]
  let stem = -1
  let longest = 0
  for (let x = shape.x0; x < shape.x1; x++) {
    const count = column(x, upper[0], upper[1]).filter(Boolean).length
    if (count > longest) {
      longest = count
      stem = x
    }
  }
  if (longest < 0.6 * (upper[1] - upper[0])) {
    return null
  }
  const stemWidth = Math.max(1, Math.min(...Array.from({ length: Math.round(h * 0.2) }, (_, i) => {
    const run = runsOf(row(shape.top + Math.round(h * 0.3) + i)).find(([ a, b ]) => shape.x0 + a <= stem && shape.x0 + b > stem)
    return run ? run[1] - run[0] : w
  })))
  // the head: at the foot, much wider than the stem, left of it
  const headRows = Array.from({ length: Math.round(h * 0.35) }, (_, i) => shape.bottom - 1 - i)
  const headWidth = Math.max(...headRows.map((y) => {
    const runs = runsOf(row(y))
    return runs.length ? runs[runs.length - 1][1] - runs[0][0] : 0
  }))
  if (headWidth < 2.5 * stemWidth) {
    return null
  }
  const headTop = shape.bottom - Math.round(h * 0.35)
  const head = { top: headTop, bottom: shape.bottom }
  if (hasHole(shape, headTop, shape.bottom, dark)) {
    return { name: 'half', x0: shape.x0, head }
  }
  // flags: dark runs crossed going down, a little right of the stem
  const probe = stem + Math.ceil(stemWidth * 1.5) + 1
  const flags = probe < shape.x1 ? runsOf(column(probe, shape.top, headTop)).length : 0
  return { name: NOTE_OF_FLAGS[Math.min(flags, 2)], x0: shape.x0, head }
}

// white pixels between `from` and `to` of a shape that the outside can't reach
function hasHole (shape, from, to, dark) {
  const w = shape.x1 - shape.x0
  const h = to - from
  const reached = new Uint8Array(w * h)
  const stack = []
  for (let x = 0; x < w; x++) {
    stack.push([ x, 0 ], [ x, h - 1 ])
  }
  for (let y = 0; y < h; y++) {
    stack.push([ 0, y ], [ w - 1, y ])
  }
  while (stack.length > 0) {
    const [ x, y ] = stack.pop()
    if (x < 0 || y < 0 || x >= w || y >= h || reached[y * w + x] || dark(shape.x0 + x, from + y)) {
      continue
    }
    reached[y * w + x] = 1
    stack.push([ x + 1, y ], [ x - 1, y ], [ x, y + 1 ], [ x, y - 1 ])
  }
  let hole = 0
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!reached[y * w + x] && !dark(shape.x0 + x, from + y)) {
        hole++
      }
    }
  }
  return hole >= Math.max(2, 0.03 * w * h)
}

// small, round, level with the head
function isDot (shape, head) {
  const w = shape.x1 - shape.x0
  const h = shape.bottom - shape.top
  const headHeight = head.bottom - head.top
  return w <= headHeight * 0.8 && h <= headHeight * 0.8 && w <= 2 * h && h <= 2 * w &&
    shape.bottom > head.top && shape.top < head.bottom + headHeight * 0.5
}

// the number OCR read in the line over the digits, when reading them alone
// gave nothing (digits a few pixels tall, touching each other)
function numberOcrRead (words, from, to) {
  const word = words.find((word) => /^\(?[0-9]{2,3}\)?$/.test(word.text) && word.confidence >= MIN_NUMBER_CONFIDENCE &&
    word.box[2] > from && word.box[0] < to)
  return word ? { value: Number(word.text.replace(/[()]/g, '')), confidence: word.confidence } : null
}

function readNumber (image, x0, y0, x1, y1, sp, textReader) {
  const left = Math.max(0, Math.round(x0))
  const top = Math.max(0, Math.round(y0))
  const right = Math.min(image.width, Math.round(x1))
  const bottom = Math.min(image.height, Math.round(y1))
  const mask = right - left > 2 && bottom - top > 2 ? blackAndWhite(image, left, top, right, bottom) : null
  if (!mask) {
    return null
  }
  const margin = 10
  const width = right - left + 2 * margin
  const data = new Uint8Array(width * (bottom - top + 2 * margin)).fill(255)
  mask.forEach((value, index) => {
    if (value) {
      const x = index % (right - left)
      const y = (index - x) / (right - left)
      data[(y + margin) * width + x + margin] = 0
    }
  })
  const crop = { data, width, height: bottom - top + 2 * margin }
  const words = textReader.readWords(prepareImageForText(crop, { sp, staves: [], syms: [] }), { digits: true }).flat()
    .filter((word) => /^[0-9]{2,3}$/.test(word.text) && word.confidence >= MIN_NUMBER_CONFIDENCE)
  const best = words.sort((one, other) => other.confidence - one.confidence)[0]
  return best ? { value: Number(best.text), confidence: best.confidence } : null
}
