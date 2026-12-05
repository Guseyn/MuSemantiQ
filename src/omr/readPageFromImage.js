'use strict'

/**
 * A page of printed music, read: from a grayscale image to the decoded page,
 * as JSON (`describeDecodedPage`), and from that to a reading
 * (`createReading`), the contract the mapper turns into MSQ.
 *
 *   1. `detectPage`: the symbols, at the scale that puts the staff space at
 *      10.6 px; `dropFingerings` takes out fingering digits.
 *   2. `readRevised`: the front end (staves, systems, bars), then the evidence
 *      model over every symbol; again with the bar lines it shows were missed.
 *   3. `decodePageTree`: meter, rhythm, accidentals, voices, ties, slurs and
 *      the rest, up to where MusicOCR would write MusicXML.
 *   4. With a `textReader` (`openTextReader`), `readTextOfPage`: the printed
 *      words, placed as titles, instrument titles, tempo marks, lyrics and
 *      labels, in the reading's `texts`; and the count above each rest of
 *      several measures, in its staves' `multiRest`.
 *
 * `image` is `{ width, height, data }`, as `src/omr/input` decodes it;
 * `models` and `meta` come from `openOmrModels`; `source` is what to record
 * about the picture (its `image` name, for one). `onProgress({ stage, ratio })`
 * is called as it goes, and `checkpoint()`, when given, is awaited between the
 * steps: it may throw to stop.
 *
 * The networks run without giving the event loop a turn, so a worker sees no
 * message while they do; a checkpoint that waits for a timer lets it see one
 * (a request to cancel, for one) between the steps.
 *
 * The reading also gets what only the picture has: `layout`, where its staves
 * are, and `crossStaveChords` (`findCrossStaveChords`), when there are any.
 *
 * Returns `{ decoded, reading }`: the decoded page as JSON, and the reading.
 */

import createReading from '#msq/omr/reading/createReading.js'
import decodePageTree from '#msq/omr/reader/decodePageTree.js'
import describeDecodedPage from '#msq/omr/reader/describeDecodedPage.js'
import detectPage from '#msq/omr/detector/detectPage.js'
import dropFingerings from '#msq/omr/detector/dropFingerings.js'
import readRevised from '#msq/omr/evidence/readRevised.js'
import OMR_MODEL_SOURCES from '#msq/omr/omrModelSources.js'
import readTextOfPage from '#msq/omr/text/readTextOfPage.js'
import listPlacedEvents from '#msq/omr/text/listPlacedEvents.js'
import findCrossStaveChords from '#msq/omr/reading/findCrossStaveChords.js'

export default async function readPageFromImage (image, { models, meta, textReader = null, source = {}, onProgress, checkpoint } = {}) {
  await checkpoint?.()
  const detected = await detectPage(image.data, image.width, image.height, models, meta, { onProgress })
  const detections = dropFingerings(detected.dets)
  await checkpoint?.()
  onProgress?.({ stage: 'reading the page', ratio: 0.7 })
  const rd = await readRevised(detections, image.width, image.height, models, meta, { gray: image })
  await checkpoint?.()
  onProgress?.({ stage: 'decoding the music', ratio: 0.9 })
  const decoded = describeDecodedPage(rd, decodePageTree(rd), {
    image: null,
    ...source,
    width: image.width,
    height: image.height,
    imgsz: detected.imgsz,
    detector: meta.size,
    fingeringFilter: true
  })
  const reading = createReading(decoded, {
    source: decoded.source,
    models: { repository: OMR_MODEL_SOURCES.repository, revision: OMR_MODEL_SOURCES.revision, detector: meta.size }
  })
  // where each stave is on the page, for the mapper to keep its proportions
  reading.layout = {
    staffSpace: Math.round(rd.layout.sp * 100) / 100,
    staves: rd.layout.staves
      .filter((stave) => stave.system >= 0)
      .map(({ system, x0, x1, y0, y1 }) => ({ system, x0: Math.round(x0), x1: Math.round(x1), y0: Math.round(y0), y1: Math.round(y1) }))
  }
  // chords across two staves, which the reader reads as one on each
  const crossStaveChords = findCrossStaveChords(image, rd, reading, listPlacedEvents(reading, decoded))
  if (crossStaveChords.length > 0) {
    reading.crossStaveChords = crossStaveChords
  }
  let textMs = null
  if (textReader) {
    await checkpoint?.()
    onProgress?.({ stage: 'reading the words', ratio: 0.95 })
    const started = Date.now()
    const { texts, restCounts } = readTextOfPage(image, rd.layout, reading, decoded, textReader)
    reading.texts = texts
    for (const { measure, count, confidence } of restCounts) {
      for (const stave of reading.measures[measure].staves) {
        if (stave && stave.multiRest) {
          stave.multiRest = { count, confidence }
        }
      }
    }
    textMs = Date.now() - started
  }
  return { decoded, reading, textMs }
}
