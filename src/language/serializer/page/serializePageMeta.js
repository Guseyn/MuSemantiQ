'use strict'

/**
 * The page-wide settings that live in the schema: titles, measure numbers, how
 * the units are spaced, the last measure and the lyrics stave.
 */

const MEASURE_NUMBERS_SCOPE_WORDS = {
  first: 'first measures',
  all: 'all measures',
  'first&last': 'first and last measures'
}

export default function serializePageMeta (schema) {
  const lines = []
  const writeText = (command, value) => {
    if (value !== undefined && value !== null && value !== '') {
      lines.push(`${command} is "${value}"`)
    }
  }
  writeText('title', schema.title)
  writeText('subtitle', schema.subtitle)
  writeText('left subtitle', schema.leftSubtitle)
  writeText('right subtitle', schema.rightSubtitle)
  writeText('page number', schema.pageNumber)

  if (schema.showMeasureNumbers) {
    const scope = MEASURE_NUMBERS_SCOPE_WORDS[schema.showMeasureNumbers] || schema.showMeasureNumbers
    // Above the measures is where they go unless the page says below.
    const below = schema.directionOfMeasureNumbers === 'down' ? ' below measures' : ''
    lines.push(`measure numbers for ${scope}${below}`)
  }
  if (schema.compressUnitsByNTimes) {
    lines.push(`compress units by ${schema.compressUnitsByNTimes} times`)
  }
  if (schema.stretchUnitsByNTimes) {
    lines.push(`stretch units by ${schema.stretchUnitsByNTimes} times`)
  }
  // Both are kept per page line, indexed from zero while the lines are named
  // from one.
  ;(schema.compressUnitsByNTimesInLines || []).forEach((times, index) => {
    if (times) {
      lines.push(`compress units by ${times} times in line ${index + 1}`)
    }
  })
  ;(schema.stretchUnitsByNTimesInLines || []).forEach((times, index) => {
    if (times) {
      lines.push(`stretch units by ${times} times in line ${index + 1}`)
    }
  })
  if (schema.hideLastMeasure) {
    lines.push('hide the last measure')
  }
  // Lyrics sit under the first stave unless the page says otherwise, and then
  // they say it once for the whole page.
  if (schema.lyricsUnderStaveIndex) {
    lines.push(`lyrics is under stave ${schema.lyricsUnderStaveIndex + 1}`)
  }
  return lines
}
