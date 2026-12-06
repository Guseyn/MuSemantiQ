'use strict'

/**
 * What each line of printed words is, from where it is on the page against
 * the staves, and the reading's `texts`:
 *
 *   - above the first system, 4 staff spaces or more: the title (the tallest line in the
 *     middle), the subtitle (other lines in the middle), and the left and
 *     right subtitles (lines at either side, usually the poet and the
 *     composer);
 *   - left of a system, level with a part, starting with a capital: the part's
 *     instrument title, on the first measure of that system;
 *   - above a stave, starting with a tempo word: a tempo mark on the measure it
 *     starts over; a metronome mark (`marks`, read by `readMetronomeMarks`
 *     from the line its `line` index names) the same way, with its note and
 *     number, and before a tempo word of the same measure;
 *   - below a stave, words each under a note: lyrics, one syllable to the note
 *     nearest its middle; a hyphen between two syllables, or at the end of
 *     one, joins it to the next; a word read as "Glo-ri" is two syllables. One
 *     word alone is a lyric only when it was read with confidence, close under
 *     the stave. Syllables under one note are verses, top to bottom
 *     (`numberVerses`);
 *   - other words above or below a stave that are musical words (dolce, cresc.,
 *     poco a poco), or long words read with confidence: a text label on the
 *     unit nearest the line's start;
 *   - "Ped." above or below a stave, alone in its line or with its release
 *     ("*"): a pedal mark the detector missed, MSQ's own symbol rather than
 *     text (`pedals`, `{ from, to, confidence }`, events of the reading): from
 *     the event nearest its start to the one nearest the release after it,
 *     or else to the last before the next "Ped." of the staff, or else the
 *     last of its measure;
 *   - numbers alone above (or below) a stave, each before the first note of a
 *     measure and after the last of the one before: measure numbers, which
 *     MSQ draws itself (`measureNumbers`, `{ application, direction, first,
 *     confidence }`): over the first measure of each line only ('first') or
 *     over others too ('all'), above ('up') or below ('down'); `first` is the
 *     number of the page's first measure, as the numbers read say, which MSQ
 *     doesn't draw: it numbers from 1. Kept when at least one number agrees
 *     with the place of its measure, the most of them; the digits over the
 *     notes, fingerings (`fingerings`, the detections), are none;
 *   - anything else (page and plate numbers, handwriting, what
 *     OCR made of a symbol): left out. A heading needs three letters or more,
 *     and an instrument title a word of two, so a line of numbers is never
 *     one; a syllable needs a letter; a line with "=" in it is not a heading.
 *
 * `lines` are tesseract's, in page pixels; words read with less confidence
 * than 0.55, or without two letters or a digit, are dropped first, and lines
 * level with each other are joined into one row (tesseract cuts a row of
 * lyrics where the gaps are wide). `layout` is
 * the evidence model's; `placed` is `listPlacedEvents`'s.
 *
 * Returns `{ title, subtitle, leftSubtitle, rightSubtitle, instruments,
 * tempos, labels, lyrics, pedals, measureNumbers }`, each title `{ text, confidence }` or null.
 */

import MUSICAL_WORDS from '#msq/omr/text/musicalWords.js'

const MIN_WORD_CONFIDENCE = 0.55
const MIN_HEADER_CONFIDENCE = 0.7
const MIN_FREE_WORD_CONFIDENCE = 0.85
const HEADING_CLEARANCE = 4

const bare = (word) => word.toLowerCase().replace(/[.,:;!?()]+/g, '')
// "Ped.", as OCR reads it, and the star that releases it
const isPedalWord = (text) => /^p[eé]d\.?$/i.test(text)
const isReleaseWord = (text) => /^[*✱⁎]$/.test(text)
const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length
// a word, an initial (J.), a number, or a hyphen between syllables
const isWord = (text) => /\p{L}.*\p{L}|^\p{L}\.?$|\d/u.test(text.replace(/^-|-$/g, '')) || text === '-'
const hasName = (line) => line.words.some((word) => /\p{L}{2}/u.test(word.text))
// a composer's or a poet's years, "(1752-1832)", a line of a heading with no letters
const isYears = (line) => /^\(?\d{3,4}\s*[-–—]\s*\d{2,4}\)?$/.test(line.text.replace(/\s+/g, ''))
// years are read with less confidence than words, and their shape says enough
const MIN_YEARS_CONFIDENCE = 0.5
// The size of a line's font, in pixels, measured two ways, and the smaller
// taken: both go wrong only upwards. Its height: capitals and ascenders reach
// about 0.72 of the font, descenders and brackets the whole of it; a pencil
// mark caught in the box makes it taller. Its width: what the letters of a
// serif font take, as parts of the font, summed; a letter OCR missed leaves
// the box wider than the text read.
const fontOfBoxHeight = (text) => /[gjpqyQ(),;[\]{}]/.test(text) ? 0.95 : 0.72
function fontSizeOfLine (line) {
  const fromHeight = (line.box[3] - line.box[1]) / fontOfBoxHeight(line.text)
  const ems = [ ...line.text ].reduce((sum, letter) => sum + letterWidth(letter), 0)
  const fromWidth = ems > 0 ? (line.box[2] - line.box[0]) / ems : Infinity
  return Math.min(fromHeight, fromWidth)
}
function letterWidth (letter) {
  if (/[ilIjtfr.,:;'’()[\]!|]/.test(letter)) {
    return 0.3
  }
  if (/[mwMW]/.test(letter)) {
    return 0.9
  }
  if (letter === ' ') {
    return 0.25
  }
  return /\p{Lu}/u.test(letter) ? 0.7 : 0.5
}

function lineOf (words) {
  return {
    words,
    text: words.map((word) => word.text).join(' '),
    confidence: mean(words.map((word) => word.confidence)),
    box: [
      Math.min(...words.map((word) => word.box[0])),
      Math.min(...words.map((word) => word.box[1])),
      Math.max(...words.map((word) => word.box[2])),
      Math.max(...words.map((word) => word.box[3]))
    ]
  }
}

export default function placeTextOfPage (lines, layout, reading, placed, marks = [], fingerings = []) {
  const texts = { title: null, subtitle: null, leftSubtitle: null, rightSubtitle: null, instruments: [], tempos: [], labels: [], lyrics: [], pedals: [], measureNumbers: null }
  const staves = layout.staves
  if (staves.length === 0) {
    return texts
  }
  const sp = layout.sp || 10
  const width = layout.width
  const musicTop = Math.min(...staves.map((stave) => stave.y0))
  const musicBottom = Math.max(...staves.map((stave) => stave.y1))

  // a bar line or a stem beside a word comes back as [ or |
  const markLines = new Set(marks.map((mark) => mark.line))
  const cleaned = lines.map((words, index) => markLines.has(index)
    ? []
    : words
      .map((word) => ({ ...word, text: word.text.replace(/^[[\]|{}]+|[[\]|{}]+$/g, '') }))
      .filter((word) => word.text && word.confidence >= MIN_WORD_CONFIDENCE && (isWord(word.text) || isReleaseWord(word.text))))
  const kept = mergeRows(cleaned.filter((words) => words.length > 0).map(lineOf), musicTop - sp * 0.5)
  // below the music, lines are kept while each is close under the one before:
  // verses of lyrics stack down; a page number far below is left out
  let reach = musicBottom
  const belowReach = new Set()
  for (const line of kept.filter((line) => line.box[1] > musicBottom).sort((one, other) => one.box[1] - other.box[1])) {
    if (line.box[1] > reach + sp * 4) {
      belowReach.add(line)
    } else {
      reach = Math.max(reach, line.box[3])
    }
  }

  const eventsOnStaff = new Map()
  for (const event of placed.events) {
    if (!eventsOnStaff.has(event.staff)) {
      eventsOnStaff.set(event.staff, [])
    }
    eventsOnStaff.get(event.staff).push(event)
  }
  const nearestEvent = (staff, x, within = Infinity) => {
    let best = null
    for (const event of eventsOnStaff.get(staff) || []) {
      if (Math.abs(event.x - x) <= within && (!best || Math.abs(event.x - x) < Math.abs(best.x - x))) {
        best = event
      }
    }
    return best
  }
  const nearestStaff = (y) => {
    let best = 0
    let bestDistance = Infinity
    staves.forEach((stave, index) => {
      const distance = y < stave.y0 ? stave.y0 - y : (y > stave.y1 ? y - stave.y1 : 0)
      if (distance < bestDistance) {
        best = index
        bestDistance = distance
      }
    })
    return best
  }
  const isMusical = (word) => MUSICAL_WORDS.expression.has(bare(word.text)) || MUSICAL_WORDS.tempo.has(bare(word.text))
  const isMusicalLine = (line) => line.words.every(isMusical) && line.words.some((word) => bare(word.text).length >= 3)
  // Allegro, Meno mosso, a tempo, Andante con moto: musical words, one of them a tempo word
  const isTempoLine = (line) => isMusicalLine(line) && line.words.some((word) => MUSICAL_WORDS.tempo.has(bare(word.text)))

  for (const mark of marks) {
    const staff = nearestStaff((mark.box[1] + mark.box[3]) / 2)
    const stave = staves[staff]
    const event = mark.box[3] < stave.y0 + sp && stave.y0 - mark.box[3] < sp * 6 ? nearestEvent(staff, mark.box[0], sp * 8) : null
    if (event) {
      texts.tempos.push({
        measure: event.measure,
        text: mark.text,
        metronome: { note: mark.note, dotted: mark.dotted, perMinute: mark.perMinute },
        confidence: mark.confidence
      })
    }
  }

  const header = []
  const pedalWords = []
  const numberWords = []
  const lyricRows = []
  const loneWords = []
  for (const line of kept) {
    const [ x0, y0, x1, y1 ] = line.box
    const middle = (y0 + y1) / 2
    // headings stand well clear of the music (7 to 17 staff spaces on the pages
    // measured); a line closer is read like any line above a stave
    if (y1 < musicTop - sp * HEADING_CLEARANCE) {
      if (isTempoLine(line) && musicTop - y1 < sp * 6) {
        const event = nearestEvent(nearestStaff(middle), x0)
        if (event) {
          texts.tempos.push({ measure: event.measure, text: line.text, confidence: line.confidence })
          continue
        }
      }
      header.push(line)
      continue
    }
    if (belowReach.has(line)) {
      continue
    }
    const staff = nearestStaff(middle)
    const stave = staves[staff]
    const systemStaves = staves.filter((other) => other.system === stave.system)
    const systemTop = Math.min(...systemStaves.map((other) => other.y0))
    const systemBottom = Math.max(...systemStaves.map((other) => other.y1))
    if (x1 <= stave.x0 + sp && middle > systemTop - sp * 2 && middle < systemBottom + sp * 2) {
      // an instrument's name, full or short (Voice, Fl., Pno.), starts with a capital
      if (!hasName(line) || !/^\p{Lu}/u.test(line.text)) {
        continue
      }
      const where = placed.staveOfStaff.get(staff)
      const system = reading.measures.findIndex((measure) => measure.system === stave.system)
      if (where && system >= 0) {
        // the part is the one whose staves, in this system, are around the name
        const inSystem = [ ...placed.staveOfStaff.entries() ].filter(([ index ]) => staves[index].system === stave.system)
        const spanOf = (part) => {
          const own = inSystem.filter(([ , other ]) => other.part === part).map(([ index ]) => staves[index])
          return [ Math.min(...own.map((other) => other.y0)) - sp, Math.max(...own.map((other) => other.y1)) + sp ]
        }
        const around = inSystem.map(([ , other ]) => other.part).find((part) => middle >= spanOf(part)[0] && middle <= spanOf(part)[1])
        const part = around === undefined ? where.part : around
        const partStaves = [ ...placed.staveOfStaff.values() ].filter((other) => other.part === part).map((other) => other.stave)
        texts.instruments.push({
          measure: system,
          firstStave: Math.min(...partStaves),
          lastStave: Math.max(...partStaves),
          text: line.text,
          confidence: line.confidence
        })
      }
      continue
    }
    const above = middle < stave.y0
    if (line.words.every((word) => /^\d{1,3}$/.test(word.text))) {
      numberWords.push(...line.words.map((word) => ({ staff, word, above: word.box[3] <= stave.y0 })))
      continue
    }
    if (line.words.every((word) => isPedalWord(word.text) || isReleaseWord(word.text))) {
      pedalWords.push(...line.words.map((word) => ({ staff, x: word.box[0], release: isReleaseWord(word.text), confidence: word.confidence })))
      continue
    }
    if (above && isTempoLine(line)) {
      const event = nearestEvent(staff, x0, sp * 8)
      if (event) {
        texts.tempos.push({ measure: event.measure, text: line.text, confidence: line.confidence })
        continue
      }
    }
    if (!above && !isMusicalLine(line)) {
      const syllables = []
      // a syllable has a letter: digits under the notes are fingerings or numbers
      for (const syllable of line.words.flatMap(splitSyllables).filter((syllable) => syllable.text === '' || /\p{L}/u.test(syllable.text))) {
        if (syllable.text === '') {
          if (syllables.length > 0) {
            syllables[syllables.length - 1].dashAfter = true
          }
          continue
        }
        const event = nearestEvent(staff, syllable.x, sp * 3)
        if (event) {
          syllables.push({ event: event.id, text: syllable.text, dashAfter: syllable.dashAfter, confidence: syllable.confidence })
        }
      }
      const distinct = new Set(syllables.map((syllable) => syllable.event))
      const confidentWord = syllables.length === 1 && /\p{L}{2}/u.test(syllables[0].text) && syllables[0].confidence >= MIN_FREE_WORD_CONFIDENCE - 0.05
      const row = { staff, top: line.box[1], height: line.box[3] - line.box[1], syllables }
      if ((syllables.length >= 2 || (confidentWord && line.box[1] - stave.y1 < sp * 4)) && distinct.size === syllables.length) {
        lyricRows.push(row)
        continue
      }
      if (confidentWord) {
        // further down: a lyric only under a syllable of the same note (below)
        loneWords.push({ row, line, above, staff })
        continue
      }
    }
    if (isMusicalLine(line) || (line.confidence >= MIN_FREE_WORD_CONFIDENCE && line.words.some((word) => /\p{L}{4,}/u.test(word.text)))) {
      const event = nearestEvent(staff, x0, sp * 8)
      if (event) {
        texts.labels.push({ event: event.id, text: line.text, placement: above ? 'above' : 'below', confidence: line.confidence })
      }
    }
  }

  // a lone word is the next verse of a note when it is close under one of its
  // syllables; otherwise, a text label when it is long enough to be one
  for (const { row, line, above, staff } of loneWords.sort((one, other) => one.row.top - other.row.top)) {
    const { event } = row.syllables[0]
    const over = lyricRows.some((other) => other.staff === staff && other.top < row.top && row.top - other.top < sp * 4 &&
      other.syllables.some((syllable) => syllable.event === event))
    if (over) {
      lyricRows.push(row)
    } else if (line.confidence >= MIN_FREE_WORD_CONFIDENCE && line.words.some((word) => /\p{L}{4,}/u.test(word.text))) {
      const nearest = nearestEvent(staff, line.box[0], sp * 8)
      if (nearest) {
        texts.labels.push({ event: nearest.id, text: line.text, placement: above ? 'above' : 'below', confidence: line.confidence })
      }
    }
  }
  texts.lyrics.push(...numberVerses(lyricRows, placed))
  texts.pedals.push(...pedalsOfWords(pedalWords, eventsOnStaff, sp))
  texts.measureNumbers = measureNumbersOfWords(numberWords, { eventsOnStaff, staves, sp, reading, fingerings })

  const sides = { middle: [], left: [], right: [] }
  const letters = (line) => (line.text.match(/\p{L}/gu) || []).length
  const named = (line) => hasName(line) && letters(line) >= 3
  const isHeading = (line) => (named(line) && line.confidence >= MIN_HEADER_CONFIDENCE) || (isYears(line) && line.confidence >= MIN_YEARS_CONFIDENCE)
  for (const line of header.filter((line) => isHeading(line) && !line.text.includes('='))) {
    const centre = (line.box[0] + line.box[2]) / 2
    sides[centre < width * 0.4 ? 'left' : (centre > width * 0.6 ? 'right' : 'middle')].push(line)
  }
  // The lines of one heading, top to bottom, each on its own line of the text
  // (MSQ breaks a title at "\n"); `size` is the height of its font, in staff
  // spaces, the median of its lines'. Years alone are not a heading.
  const joined = (group) => {
    const lines = [ ...group ].sort((one, other) => one.box[1] - other.box[1])
    if (!lines.some(named)) {
      return null
    }
    const sizes = lines.map((line) => fontSizeOfLine(line) / sp).sort((one, other) => one - other)
    return {
      text: lines.map((line) => line.text).join('\\n'),
      confidence: Math.min(...lines.map((line) => line.confidence)),
      size: Math.round(sizes[Math.floor(sizes.length / 2)] * 10) / 10
    }
  }
  const byHeight = sides.middle.filter(named).sort((one, other) => (other.box[3] - other.box[1]) - (one.box[3] - one.box[1]))
  if (byHeight.length > 0) {
    texts.title = joined([ byHeight[0] ])
    texts.subtitle = joined(sides.middle.filter((line) => line !== byHeight[0]))
  }
  texts.leftSubtitle = joined(sides.left)
  texts.rightSubtitle = joined(sides.right)
  return texts
}

// The verse of each syllable, from 1. Under a note with a syllable in every
// verse, they are numbered top to bottom. Under a note with fewer (a note
// held in one verse and sung in another), each goes to the verse whose height
// it is nearest to, measured at the nearest note of the stave that has them
// all, in order: rows of lyrics are not level across a page (MSQ itself moves
// a verse down from a note on), so heights are compared only near the note.
/*
  Each "Ped." a pedal: from the event nearest it, to the event nearest the
  release after it, or else the last before the next "Ped.", or else the last
  of its measure. One with no event after its first is left out: a pedal needs
  two events.
*/
function pedalsOfWords (words, eventsOnStaff, sp) {
  const pedals = []
  for (const [ staff, events ] of eventsOnStaff) {
    const ordered = [ ...events ].sort((one, other) => one.x - other.x)
    const own = words.filter((word) => word.staff === staff).sort((one, other) => one.x - other.x)
    const nearest = (x) => ordered.reduce((best, event) => (!best || Math.abs(event.x - x) < Math.abs(best.x - x) ? event : best), null)
    own.forEach((word, index) => {
      if (word.release) {
        return
      }
      const from = nearest(word.x)
      if (!from || Math.abs(from.x - word.x) > sp * 4) {
        return
      }
      const next = own.slice(index + 1)
      const release = next.length > 0 && next[0].release ? next[0] : null
      const nextPedal = next.find((other) => !other.release)
      let to = null
      if (release) {
        to = [ ...ordered ].reverse().find((event) => event.x <= release.x + sp) || null
      } else if (nextPedal) {
        to = [ ...ordered ].reverse().find((event) => event.x < nearest(nextPedal.x).x) || null
      } else {
        to = [ ...ordered ].reverse().find((event) => event.measure === from.measure) || null
      }
      if (to && to.x > from.x) {
        pedals.push({ from: from.id, to: to.id, confidence: word.confidence })
      }
    })
  }
  return pedals
}

/*
  The measure numbers among the numbers read alone by the staves (see the
  header). A number is a measure's when it is close over (or under) the stave,
  before the first event of the measure and after the last of the measure
  before on that staff, and not on a fingering. The page's first measure is
  numbered as the most of them say; the numbers that disagree are left out.
*/
const NUMBER_REACH = 4 // staff spaces from the stave
function measureNumbersOfWords (numberWords, { eventsOnStaff, staves, sp, reading, fingerings }) {
  const onFingering = (box) => fingerings.some(({ xyxy }) => box[0] < xyxy[2] && box[2] > xyxy[0] && box[1] < xyxy[3] && box[3] > xyxy[1])
  const found = []
  for (const { staff, word, above } of numberWords) {
    const stave = staves[staff]
    const gap = above ? stave.y0 - word.box[3] : word.box[1] - stave.y1
    if (gap < 0 || gap > NUMBER_REACH * sp || onFingering(word.box)) {
      continue
    }
    const events = eventsOnStaff.get(staff) || []
    const firstOf = new Map()
    const lastOf = new Map()
    for (const event of events) {
      firstOf.set(event.measure, Math.min(firstOf.get(event.measure) ?? Infinity, event.x))
      lastOf.set(event.measure, Math.max(lastOf.get(event.measure) ?? -Infinity, event.x))
    }
    // the measure the number is before the first event of
    const measure = [ ...firstOf.keys() ].filter((index) => firstOf.get(index) >= word.box[2]).sort((one, other) => firstOf.get(one) - firstOf.get(other))[0]
    if (measure === undefined || (lastOf.has(measure - 1) && lastOf.get(measure - 1) > word.box[0])) {
      continue
    }
    found.push({ measure, number: Number(word.text), above, confidence: word.confidence })
  }
  if (found.length === 0) {
    return null
  }
  // the first measure's number as each says it, and the one the most say
  const votes = new Map()
  for (const { measure, number } of found) {
    votes.set(number - measure, (votes.get(number - measure) || 0) + 1)
  }
  const [ first ] = [ ...votes.entries() ].sort((one, other) => other[1] - one[1])[0]
  const agreeing = found.filter(({ measure, number }) => number - measure === first)
  if (first < 1) {
    return null
  }
  const startsLine = (measure) => measure === 0 || (reading.systems || []).some((system) => system.firstMeasure === measure)
  return {
    application: agreeing.every(({ measure }) => startsLine(measure)) ? 'first' : 'all',
    direction: agreeing.filter(({ above }) => above).length * 2 >= agreeing.length ? 'up' : 'down',
    first,
    confidence: Math.min(...agreeing.map(({ confidence }) => confidence))
  }
}

function numberVerses (lyricRows, placed) {
  const xOfEvent = new Map(placed.events.map((event) => [ event.id, event.x ]))
  const byStaff = new Map()
  for (const row of lyricRows) {
    for (const syllable of row.syllables) {
      const underNote = byStaff.get(row.staff) || new Map()
      byStaff.set(row.staff, underNote)
      const column = underNote.get(syllable.event) || []
      underNote.set(syllable.event, column)
      column.push({ top: row.top, syllable })
    }
  }
  const lyrics = []
  for (const underNote of byStaff.values()) {
    const columns = [ ...underNote.entries() ].map(([ event, column ]) => ({ x: xOfEvent.get(event) ?? 0, column: column.sort((one, other) => one.top - other.top) }))
    const verseCount = Math.max(...columns.map(({ column }) => column.length))
    const full = columns.filter(({ column }) => column.length === verseCount)
    for (const { x, column } of columns) {
      const reference = full.reduce((best, other) => Math.abs(other.x - x) < Math.abs(best.x - x) ? other : best).column
      let verse = -1
      column.forEach(({ top, syllable }, rank) => {
        // the nearest verse after the one before, leaving room for those after
        let chosen = verse + 1
        for (let candidate = verse + 1; candidate <= verseCount - (column.length - rank); candidate++) {
          if (Math.abs(reference[candidate].top - top) < Math.abs(reference[chosen].top - top)) {
            chosen = candidate
          }
        }
        verse = chosen
        lyrics.push({ ...syllable, verse: verse + 1 })
      })
    }
  }
  return lyrics
}

// lines level with each other, at least half of the shorter's height, are one row;
// lines above the music (titles) are left as they are
function mergeRows (lines, musicTop) {
  const rows = []
  for (const line of [ ...lines ].sort((one, other) => one.box[0] - other.box[0])) {
    const row = line.box[3] < musicTop
      ? null
      : rows.find((other) => {
        if (other.box[3] < musicTop) {
          return false
        }
        const overlap = Math.min(other.box[3], line.box[3]) - Math.max(other.box[1], line.box[1])
        return overlap >= 0.5 * Math.min(other.box[3] - other.box[1], line.box[3] - line.box[1])
      })
    if (row) {
      const merged = lineOf([ ...row.words, ...line.words ].sort((one, other) => one.box[0] - other.box[0]))
      Object.assign(row, merged)
    } else {
      rows.push(line)
    }
  }
  return rows
}

// "Glo-ri" is two syllables, the first with a dash after; each gets its share of
// the word's width, by letters. A hyphen alone, or at the start, joins the
// syllable before (an empty text says so).
function splitSyllables (word) {
  const parts = word.text.split('-')
  const letters = word.text.length || 1
  const width = word.box[2] - word.box[0]
  const syllables = []
  let at = 0
  parts.forEach((part, index) => {
    const start = word.box[0] + width * at / letters
    at += part.length + 1
    const end = word.box[0] + width * Math.min(at - 1, letters) / letters
    if (part === '') {
      if (index < parts.length - 1) {
        syllables.push({ text: '' })
      } else if (syllables.length > 0) {
        syllables[syllables.length - 1].dashAfter = true
      }
      return
    }
    syllables.push({ text: part, x: (start + end) / 2, dashAfter: index < parts.length - 1 && parts[index + 1] !== '', confidence: word.confidence })
  })
  return syllables
}
