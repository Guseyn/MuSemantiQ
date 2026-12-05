'use strict'

/**
 * The printed words of a reading (`reading.texts`, when OCR ran), into the
 * page schema as MSQ has them:
 *
 *   - `title`, `subtitle`, `leftSubtitle`, `rightSubtitle` of the page;
 *   - an instrument title on the first measure of its system, over the staves
 *     of its part (`instrumentTitlesParams`), drawn on that line only, as on
 *     the paper;
 *   - a tempo mark on its measure (`tempoMark`), the first one of a measure
 *     kept;
 *   - lyrics on their units (`relatedLyrics`), with a dash after when the
 *     syllable continues;
 *   - a text label on its unit, above or below (a `noteLetter` articulation,
 *     what `with text "dolce" below` makes).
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
  for (const tempo of texts.tempos) {
    const params = measuresParams[tempo.measure]
    if (params && !params.tempoMark) {
      params.tempoMark = { textValueParts: [ safe(tempo.text) ] }
      check(whereOfMeasure(tempo.measure), 'the tempo mark', tempo)
    }
  }
  for (const lyric of texts.lyrics) {
    const placed = context.unitOfEvent.get(lyric.event)
    if (placed && !placed.unit.relatedLyrics) {
      placed.unit.relatedLyrics = [ { textValue: safe(lyric.text), ...(lyric.dashAfter ? { dashAfter: true } : {}) } ]
      check(placed.where, 'the syllable', lyric)
    }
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
