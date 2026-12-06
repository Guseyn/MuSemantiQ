'use strict'

/**
 * The printed words of a reading (`reading.texts`, when OCR ran), into the
 * page schema as MSQ has them:
 *
 *   - `title`, `subtitle`, `leftSubtitle`, `rightSubtitle` of the page;
 *   - an instrument title on the first measure of its system, over the staves
 *     of its part (`instrumentTitlesParams`), drawn on that line only, as on
 *     the paper;
 *   - a tempo mark on its measure (`tempoMark`): its word, and its metronome
 *     mark, the note as MSQ names it (`quarter`, `quarterDotted`), so
 *     "Allegro (quarter = 132)", which the player also plays at. A mark and a
 *     word on lines of their own over one measure are joined; otherwise the
 *     first of a measure is kept;
 *   - lyrics on their units (`relatedLyrics`), one for each verse, with a dash
 *     after when the syllable continues; a verse with no syllable on a unit
 *     that has one in a later verse is given an empty one, `with lyrics ""`,
 *     so each verse stays on its own line;
 *   - a text label on its unit, above or below (a `noteLetter` articulation,
 *     what `with text "dolce" below` makes), fingerings too;
 *   - measure numbers (`measureNumbers`), as the page's own: `measure numbers`
 *     for first or all measures, above or below; a page numbered from
 *     another number than 1 is listed with the places to check, as MSQ
 *     numbers from 1.
 *
 * A double quote read by OCR is written as ”: MSQ text is between double quotes.
 * Words are read with some doubt, so each read with less confidence than 0.8
 * is listed in the comment of places to check, through the repairs.
 */

const DOUBTFUL = 0.8

// MSQ text goes between double quotes and isn't escaped, so a double quote OCR
// read becomes a closing curly one
const safe = (text) => text.replace(/"/g, '”')

export default function applyTexts (reading, pageSchema, measuresParams, context, whereOfMeasure) {
  const texts = reading.texts
  if (!texts) {
    return
  }
  const check = (where, what, { text, confidence }) => {
    if (confidence < DOUBTFUL) {
      // the comment of places to check is itself between double quotes
      context.repairs.push({ ...where, kind: 'text', text: `${what} “${safe(text)}” was read with some doubt (${confidence.toFixed(2)})` })
    }
  }
  for (const field of [ 'title', 'subtitle', 'leftSubtitle', 'rightSubtitle' ]) {
    if (texts[field]) {
      pageSchema[field] = safe(texts[field].text)
      check({ line: 1 }, `the ${field.replace('S', ' s').toLowerCase()}`, texts[field])
    }
  }
  // measure numbers MSQ draws itself, over the measures the page had them on
  if (texts.measureNumbers) {
    const { application, direction, first } = texts.measureNumbers
    pageSchema.showMeasureNumbers = application
    pageSchema.directionOfMeasureNumbers = direction
    if (first !== 1) {
      context.repairs.push({ line: 1, kind: 'measureNumbers', text: `the measures are numbered from ${first} on the page; MSQ numbers them from 1` })
    }
  }
  for (const instrument of texts.instruments) {
    const params = measuresParams[instrument.measure]
    if (!params) {
      continue
    }
    params.instrumentTitlesParams = params.instrumentTitlesParams || []
    params.instrumentTitlesParams.push({
      value: safe(instrument.text),
      staveNumber: instrument.firstStave,
      staveStartNumber: instrument.firstStave,
      staveEndNumber: instrument.lastStave
    })
    check(whereOfMeasure(instrument.measure), 'the instrument title', instrument)
  }
  const temposOfMeasure = new Map()
  for (const tempo of texts.tempos) {
    temposOfMeasure.set(tempo.measure, [ ...(temposOfMeasure.get(tempo.measure) || []), tempo ])
  }
  for (const [ measure, tempos ] of temposOfMeasure) {
    const params = measuresParams[measure]
    if (!params || params.tempoMark) {
      continue
    }
    const mark = tempos.find((tempo) => tempo.metronome)
    const word = mark && mark.text ? mark : tempos.find((tempo) => !tempo.metronome && tempo.text) || mark || tempos[0]
    const text = safe(word.text || '')
    if (mark) {
      const { note, dotted, perMinute } = mark.metronome
      const symbol = dotted ? `${note}Dotted` : note
      params.tempoMark = { textValueParts: text ? [ `${text} (`, symbol, ` = ${perMinute})` ] : [ '', symbol, ` = ${perMinute}` ] }
      check(whereOfMeasure(measure), 'the metronome mark', { text: `${text}${text ? ' ' : ''}${symbol} = ${perMinute}`, confidence: Math.min(mark.confidence, word.confidence) })
    } else {
      params.tempoMark = { textValueParts: [ text ] }
      check(whereOfMeasure(measure), 'the tempo mark', word)
    }
  }
  const versesOfUnit = new Map()
  for (const lyric of texts.lyrics) {
    const placed = context.unitOfEvent.get(lyric.event)
    if (!placed || placed.unit.relatedLyrics) {
      continue
    }
    const verses = versesOfUnit.get(placed) || []
    versesOfUnit.set(placed, verses)
    const verse = (lyric.verse || 1) - 1
    if (!verses[verse]) {
      verses[verse] = { textValue: safe(lyric.text), ...(lyric.dashAfter ? { dashAfter: true } : {}) }
      check(placed.where, verse === 0 ? 'the syllable' : `the syllable of verse ${verse + 1}`, lyric)
    }
  }
  for (const [ placed, verses ] of versesOfUnit) {
    placed.unit.relatedLyrics = Array.from(verses, (syllable) => syllable || { textValue: '' })
  }
  for (const label of texts.labels) {
    const placed = context.unitOfEvent.get(label.event)
    if (placed) {
      placed.unit.articulationParams = placed.unit.articulationParams || []
      placed.unit.articulationParams.push({ name: 'noteLetter', direction: label.placement === 'above' ? 'up' : 'down', textValue: safe(label.text) })
      check(placed.where, 'the text', label)
    }
  }
}
