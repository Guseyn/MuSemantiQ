'use strict'

/**
 * The printed words of a page, placed: the page with its music erased and
 * enlarged (`prepareImageForText`), read by tesseract (`textReader`, from
 * `openTextReader`), brought back to page pixels and placed against the
 * staves and events (`placeTextOfPage`), metronome marks among them
 * (`readMetronomeMarks`, which read the note from the page). Then, apart, the count above each
 * rest of several measures (`readMultiRestCounts`). Returns
 * `{ texts, restCounts }`: the reading's `texts`, and
 * `[ { measure, count, confidence } ]`.
 */

import prepareImageForText from '#msq/omr/text/prepareImageForText.js'
import placeTextOfPage from '#msq/omr/text/placeTextOfPage.js'
import listPlacedEvents from '#msq/omr/text/listPlacedEvents.js'
import readMultiRestCounts from '#msq/omr/text/readMultiRestCounts.js'
import readMetronomeMarks from '#msq/omr/text/readMetronomeMarks.js'

export default function readTextOfPage (image, layout, reading, decoded, textReader) {
  const prepared = prepareImageForText(image, layout)
  const lines = textReader.readWords(prepared).map((words) => words.map((word) => ({
    ...word,
    box: word.box.map((value) => value / prepared.scale)
  })))
  const placed = listPlacedEvents(reading, decoded)
  const marks = lines.flatMap((words, line) => readMetronomeMarks(image, words, layout.sp || 10, textReader).map((mark) => ({ ...mark, line })))
  return {
    texts: placeTextOfPage(lines, layout, reading, placed, marks),
    restCounts: readMultiRestCounts(image, layout, reading, placed, textReader)
  }
}
