'use strict'

/**
 * The printed words of a page, placed: the page with its music erased and
 * enlarged (`prepareImageForText`), read by tesseract (`textReader`, from
 * `openTextReader`), brought back to page pixels and placed against the
 * staves and events (`placeTextOfPage`). Then, apart, the count above each
 * rest of several measures (`readMultiRestCounts`). Returns
 * `{ texts, restCounts }`: the reading's `texts`, and
 * `[ { measure, count, confidence } ]`.
 */

import prepareImageForText from '#msq/omr/text/prepareImageForText.js'
import placeTextOfPage from '#msq/omr/text/placeTextOfPage.js'
import listPlacedEvents from '#msq/omr/text/listPlacedEvents.js'
import readMultiRestCounts from '#msq/omr/text/readMultiRestCounts.js'

export default function readTextOfPage (image, layout, reading, decoded, textReader) {
  const prepared = prepareImageForText(image, layout)
  const lines = textReader.readWords(prepared).map((words) => words.map((word) => ({
    ...word,
    box: word.box.map((value) => value / prepared.scale)
  })))
  const placed = listPlacedEvents(reading, decoded)
  return {
    texts: placeTextOfPage(lines, layout, reading, placed),
    restCounts: readMultiRestCounts(image, layout, reading, placed, textReader)
  }
}
