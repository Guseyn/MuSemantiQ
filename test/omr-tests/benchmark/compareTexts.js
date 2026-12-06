'use strict'

/**
 * How many printed words OCR found: `{ printedWords, readWords, foundWords }`.
 * A word is found when a read word of the same kind is the same word (see
 * `textsOfPageSchema`), each read word counting once. Headings and instrument
 * titles are compared as sets of words: a title drawn on every line is
 * written once in MSQ, `for each line`, and read on every line.
 */

const SETS = new Set([ 'heading', 'instrument' ])

function counted (texts) {
  const counts = new Map()
  const seen = new Set()
  for (const { kind, word } of texts) {
    const key = `${kind}:${word}`
    if (SETS.has(kind) && seen.has(key)) {
      continue
    }
    seen.add(key)
    counts.set(key, (counts.get(key) || 0) + 1)
  }
  return counts
}

export default function compareTexts (printed, read) {
  const printedCounts = counted(printed)
  const readCounts = counted(read)
  let foundWords = 0
  for (const [ key, count ] of printedCounts) {
    foundWords += Math.min(count, readCounts.get(key) || 0)
  }
  const total = (counts) => [ ...counts.values() ].reduce((sum, count) => sum + count, 0)
  return { printedWords: total(printedCounts), readWords: total(readCounts), foundWords }
}
