'use strict'

/**
 * A picture of a page of printed music as MSQ text.
 *
 * `picture` is a PNG or JPEG file's bytes (`Uint8Array`, `ArrayBuffer`), in a
 * browser also a `Blob`, `File` or `ImageBitmap` (and so any format the
 * browser opens), or a grayscale image already decoded
 * (`{ width, height, data }`). A PDF has pages: use
 * `translateImagesToMsqPages`.
 *
 * Options:
 *
 *   - `omrModels` (required): what `setupOmrModels` gives;
 *   - `preprocess`: `{ orientation, illumination }`, both false by default.
 *     For photos, turn both on: `orientation` straightens a crooked page and
 *     turns a sideways one, `illumination` evens out the light. A clean scan
 *     reads best as it is;
 *   - `name`: what to call the picture in the reading (its file name);
 *   - `confidenceCommentThreshold`: units read with less confidence than this
 *     are listed in the comment at the top of the MSQ (0.6; 0 lists none);
 *   - `pageStyles`: false to leave out the sizes measured on the picture (the
 *     page line width, the space between staves and lines, the font sizes of
 *     the headings), which are written as styles at the top otherwise;
 *   - `asUpstream`: read the page as MusicOCR does, without the steps this
 *     app adds before the reader (see `readPageFromImage`); for tests;
 *   - `backgroundColor`: the page's colour, written as a style at the top
 *     ('white'; null leaves it out, for MSQ's own);
 *   - `fontSources`: what `setupFonts` gives, to make `page line width` as wide
 *     as the widest line MSQ draws (see `translateReadingToMsq`); without it,
 *     a line MSQ spaces wider than the picture's is drawn past the width;
 *   - `onProgress({ stage, ratio })`: called as it goes, `ratio` from 0 to 1;
 *   - `signal`: an `AbortSignal`. A running network cannot be stopped, so it
 *     stops at the next step, throwing the signal's reason. With a signal, it
 *     gives the event loop a turn between the steps, so that a worker can take
 *     the message that aborts it.
 *
 * Returns `{ msqText, reading, pageSchema, customStyles, comments, diagnostics }`:
 * `diagnostics` holds whether the page schema is valid, the repairs made, the
 * models and picture the reading came from, what preprocessing did, and how
 * long each step took, in milliseconds.
 */

import correctPageOrientation from '#msq/omr/vision/correctPageOrientation.js'
import decodeImageToGrayscale from '#msq/omr/input/decodeImageToGrayscale.js'
import flattenIllumination from '#msq/omr/vision/flattenIllumination.js'
import readPageFromImage from '#msq/omr/readPageFromImage.js'
import translateReadingToMsq from '#msq/omr/translateReadingToMsq.js'

export default async function translateImageToMsq (picture, options = {}) {
  const { omrModels, preprocess = {}, name = null, confidenceCommentThreshold, onProgress, signal } = options
  if (!omrModels || !omrModels.models) {
    throw new Error('translateImageToMsq needs options.omrModels: call setupOmrModels first')
  }
  const timings = {}
  let last = Date.now()
  const step = (stage, ratio) => {
    signal?.throwIfAborted()
    onProgress?.({ stage, ratio })
  }
  const took = (what) => {
    const now = Date.now()
    timings[what] = now - last
    last = now
  }

  step('decoding the picture', 0)
  let image = isGrayscaleImage(picture) ? picture : await decodeImageToGrayscale(picture)
  took('decode')
  const preprocessing = { orientation: null, illumination: false }
  if (preprocess.orientation) {
    step('straightening the page', 0.02)
    const corrected = correctPageOrientation(image)
    image = corrected.image
    preprocessing.orientation = { quarterTurns: corrected.quarterTurns, skew: corrected.skew }
  }
  if (preprocess.illumination) {
    step('evening out the light', 0.04)
    image = flattenIllumination(image)
    preprocessing.illumination = true
  }
  took('preprocess')

  const { reading, textMs } = await readPageFromImage(image, {
    models: omrModels.models,
    meta: omrModels.meta,
    textReader: omrModels.textReader || null,
    source: { image: name },
    asUpstream: Boolean(options.asUpstream),
    onProgress: ({ stage, ratio }) => step(stage, 0.05 + 0.9 * ratio),
    checkpoint: signal
      ? async () => {
        await yieldToEventLoop()
        signal.throwIfAborted()
      }
      : null
  })
  took('recognize')
  if (textMs !== null) {
    timings.recognize -= textMs
    timings.text = textMs
  }
  step('writing MSQ', 0.96)
  const { msqText, pageSchema, customStyles, comments, diagnostics } = translateReadingToMsq(reading, {
    ...(confidenceCommentThreshold === undefined ? {} : { confidenceCommentThreshold }),
    ...(options.pageStyles === undefined ? {} : { pageStyles: options.pageStyles }),
    ...(options.fontSources ? { fontSources: options.fontSources } : {}),
    ...(options.backgroundColor === undefined ? {} : { backgroundColor: options.backgroundColor })
  })
  took('msq')
  onProgress?.({ stage: 'done', ratio: 1 })
  return { msqText, reading, pageSchema, customStyles, comments, diagnostics: { ...diagnostics, preprocessing, timings } }
}

/*
  One turn of the event loop, so that messages waiting for this worker are
  taken. A message to itself, not a timer: browsers slow timers down in pages
  that are not in view, to a second or more.
*/
function yieldToEventLoop () {
  return new Promise((resolve) => {
    const channel = new MessageChannel()
    channel.port1.onmessage = () => {
      channel.port1.close()
      resolve()
    }
    channel.port2.postMessage(null)
  })
}

function isGrayscaleImage (picture) {
  return Boolean(picture) && Number.isInteger(picture.width) && Number.isInteger(picture.height) &&
    picture.data instanceof Uint8Array && picture.data.length === picture.width * picture.height
}
