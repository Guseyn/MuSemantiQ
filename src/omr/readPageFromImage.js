'use strict'

/**
 * A page of printed music, read: from a grayscale image to the decoded page,
 * as JSON (`describeDecodedPage`), and from that to a reading
 * (`createReading`), the contract the mapper turns into MSQ.
 *
 *   1. `detectPage`: the symbols, at the scale that puts the staff space at
 *      10.6 px; the fingering digits are taken out: those MusicOCR's
 *      `fingeringDigits` finds, and (this app) rows of them over the notes of
 *      a sequence that `fingeringRows` finds, unless `asUpstream`.
 *   2. `readRevised`: the front end (staves, systems, bars), then the evidence
 *      model over every symbol; again with the bar lines it shows were missed.
 *   3. `decodePageTree`: meter, rhythm, accidentals, voices, ties, slurs and
 *      the rest, up to where MusicOCR would write MusicXML.
 *   4. With a `textReader` (`openTextReader`), `readTextOfPage`: the printed
 *      words, placed as titles, instrument titles, tempo marks, lyrics and
 *      labels (fingerings among them, the digits `dropFingerings` took out),
 *      in the reading's `texts`; and the count above each rest of
 *      several measures, in its staves' `multiRest`.
 *
 * `image` is `{ width, height, data }`, as `src/omr/input` decodes it;
 * `models` and `meta` come from `openOmrModels`; `source` is what to record
 * about the picture (its `image` name, for one). `onProgress({ stage, ratio })`
 * is called as it goes, and `checkpoint()`, when given, is awaited between the
 * steps: it may throw to stop.
 *
 * `asUpstream` reads the page as MusicOCR does, without what this app adds
 * before the reader (the fingering rows): the tests compare that with
 * MusicOCR's own reading.
 *
 * The networks run without giving the event loop a turn, so a worker sees no
 * message while they do; a checkpoint that waits for a timer lets it see one
 * (a request to cancel, for one) between the steps.
 *
 * The reading also gets what only the picture has: `layout`, where its staves
 * are, and `crossStaveChords` (`findCrossStaveChords`), `splitChords`
 * (`findSplitChords`) and `crossStaveBeams` (the beamed groups `attach` found
 * on two staves), when there are any.
 *
 * Returns `{ decoded, reading }`: the decoded page as JSON, and the reading.
 */

import createReading from '#msq/omr/reading/createReading.js'
import decodePageTree from '#msq/omr/reader/decodePageTree.js'
import describeDecodedPage from '#msq/omr/reader/describeDecodedPage.js'
import detectPage from '#msq/omr/detector/detectPage.js'
import fingeringDigits from '#msq/omr/detector/fingeringDigits.js'
import fingeringRows from '#msq/omr/detector/fingeringRows.js'
import readRevised from '#msq/omr/evidence/readRevised.js'
import OMR_MODEL_SOURCES from '#msq/omr/omrModelSources.js'
import readTextOfPage from '#msq/omr/text/readTextOfPage.js'
import listPlacedEvents from '#msq/omr/text/listPlacedEvents.js'
import findCrossStaveChords from '#msq/omr/reading/findCrossStaveChords.js'
import findSplitChords from '#msq/omr/reading/findSplitChords.js'
import findNotesUnderFarBeams from '#msq/omr/reader/findNotesUnderFarBeams.js'
import findClefOctaves from '#msq/omr/reader/findClefOctaves.js'
import findGraceHeads from '#msq/omr/reader/findGraceHeads.js'

export default async function readPageFromImage (image, { models, meta, textReader = null, source = {}, onProgress, checkpoint, asUpstream = false } = {}) {
  await checkpoint?.()
  const detected = await detectPage(image.data, image.width, image.height, models, meta, { onProgress })
  // the digits taken out, read later as fingerings, text over their notes
  const fingeringIndexes = new Set([ ...fingeringDigits(detected.dets), ...(asUpstream ? [] : fingeringRows(detected.dets)) ])
  const detections = detected.dets.filter((_, index) => !fingeringIndexes.has(index))
  const fingerings = detected.dets.filter((_, index) => fingeringIndexes.has(index))
  await checkpoint?.()
  onProgress?.({ stage: 'reading the page', ratio: 0.7 })
  const rd = await readRevised(detections, image.width, image.height, models, meta, { gray: image })
  await checkpoint?.()
  onProgress?.({ stage: 'decoding the music', ratio: 0.9 })
  // notes of a beamed group that crosses to the other stave, read as quarters
  // treble clefs with an 8 or a 15 the detector didn't see
  findClefOctaves(rd, image)
  // grace notes drawn small, read as ordinary notes
  findGraceHeads(rd)
  const notesUnderFarBeams = findNotesUnderFarBeams(rd, image)
  if (notesUnderFarBeams.size > 0) {
    rd.notesUnderFarBeams = notesUnderFarBeams
  }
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
  const placed = listPlacedEvents(reading, decoded)
  const crossStaveChords = findCrossStaveChords(image, rd, reading, placed)
  if (crossStaveChords.length > 0) {
    reading.crossStaveChords = crossStaveChords
  }
  // beamed groups whose notes are on two staves, as event ids, left to right
  if (rd.crossStaffBeamGroups) {
    const eventOfSymbol = new Map()
    for (const measure of reading.measures) {
      for (const stave of measure.staves) {
        for (const voice of (stave ? stave.voices : [])) {
          for (const event of voice.events) {
            if (event.symbol !== null && event.symbol !== undefined) {
              eventOfSymbol.set(event.symbol, event.id)
            }
          }
        }
      }
    }
    const groups = rd.crossStaffBeamGroups
      .map((group) => group.map((symbol) => eventOfSymbol.get(symbol)).filter((id) => id !== undefined))
      .filter((group) => group.length > 1)
    if (groups.length > 0) {
      reading.crossStaveBeams = groups
    }
  }
  // chords with a second, read as two notes one after the other
  const splitChords = findSplitChords(image, rd, reading, placed)
  if (splitChords.length > 0) {
    reading.splitChords = splitChords
  }
  let textMs = null
  if (textReader) {
    await checkpoint?.()
    onProgress?.({ stage: 'reading the words', ratio: 0.95 })
    const started = Date.now()
    const { texts, restCounts } = readTextOfPage(image, rd.layout, reading, decoded, textReader, fingerings)
    reading.texts = texts
    // a "Ped." the detector missed, read as a word: a pedal, unless one starts there already
    for (const pedal of texts.pedals || []) {
      if (!reading.spans.some((span) => span.kind === 'pedal' && span.from === pedal.from)) {
        reading.spans.push({ kind: 'pedal', from: pedal.from, to: pedal.to })
      }
    }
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
