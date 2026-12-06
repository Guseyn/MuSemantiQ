'use strict'

/**
 * The printed words of a page schema, as `{ kind, word }`, for comparing what
 * OCR read with what was printed: `heading` (title and subtitles),
 * `instrument`, `tempo`, `lyric` (the first verse; `lyric 2` the second, and
 * so on, so a syllable put in the wrong verse is a word wrong) and `label`
 * (text by a unit). Words are compared in lower case without punctuation around them,
 * so "dim." and "dim" are the same word.
 */

export const normalizeWord = (word) => word.toLowerCase().replace(/^[.,:;!?()"'[\]]+|[.,:;!?()"'[\]]+$/g, '')

// "\n" (a backslash and an n) breaks a title or a subtitle into lines in MSQ
const wordsOf = (kind, text) => String(text).split(/\s+|\\n/).map(normalizeWord).filter(Boolean).map((word) => ({ kind, word }))

export default function textsOfPageSchema (pageSchema) {
  const texts = []
  for (const field of [ 'title', 'subtitle', 'leftSubtitle', 'rightSubtitle' ]) {
    if (pageSchema[field]) {
      texts.push(...wordsOf('heading', pageSchema[field]))
    }
  }
  for (const measure of pageSchema.measuresParams || []) {
    for (const title of measure.instrumentTitlesParams || []) {
      texts.push(...wordsOf('instrument', title.value))
    }
    if (measure.tempoMark) {
      texts.push(...wordsOf('tempo', measure.tempoMark.textValueParts.filter((part) => typeof part === 'string').join(' ')))
    }
    for (const stave of measure.stavesParams || []) {
      for (const voice of stave.voicesParams || []) {
        for (const unit of voice) {
          for (const [ verse, lyric ] of (unit.relatedLyrics || []).entries()) {
            if (lyric.textValue) {
              texts.push(...wordsOf(verse === 0 ? 'lyric' : `lyric ${verse + 1}`, lyric.textValue))
            }
          }
          for (const articulation of unit.articulationParams || []) {
            if (articulation.name === 'noteLetter' && articulation.textValue) {
              texts.push(...wordsOf('label', articulation.textValue))
            }
          }
        }
      }
    }
  }
  return texts
}
