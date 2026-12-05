'use strict'

/**
 * The printed words of a page schema, as `{ kind, word }`, for comparing what
 * OCR read with what was printed: `heading` (title and subtitles),
 * `instrument`, `tempo`, `lyric` (the first verse) and `label` (text by a
 * unit). Words are compared in lower case without punctuation around them,
 * so "dim." and "dim" are the same word.
 */

export const normalizeWord = (word) => word.toLowerCase().replace(/^[.,:;!?()"'[\]]+|[.,:;!?()"'[\]]+$/g, '')

const wordsOf = (kind, text) => String(text).split(/\s+/).map(normalizeWord).filter(Boolean).map((word) => ({ kind, word }))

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
          const lyric = (unit.relatedLyrics || [])[0]
          if (lyric && lyric.textValue) {
            texts.push(...wordsOf('lyric', lyric.textValue))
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
