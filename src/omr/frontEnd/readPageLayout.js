'use strict'

/**
 * The first half of recognition, up to the evidence model: what is on a page
 * and where.
 *
 *   1. `detectPage` runs the detector at the scale that puts the staff space at
 *      10.6 px, and gives one record a symbol (class, confidence, box and, for
 *      notes and rests, staff position, stem, dots, grace and voice).
 *   2. `dropFingerings` takes out the digits the detector reads as tuplet
 *      numbers but that are fingerings (MusicOCR's filter).
 *   3. `build` merges the boxes into symbols and finds the staves (from the ink
 *      when it can, from the measure boxes when it cannot), the systems, the bar
 *      lines of each staff and the staff and bar of every symbol.
 *
 * `image` is a grayscale image (`{ width, height, data }`, as `src/omr/input`
 * decodes it); `models` and `meta` are what `openOmrModels` opens. `cuts` are
 * bar lines to add, which the reader finds it missed (M5); none the first time.
 *
 * Returns `{ detections, imgsz, ink, linksModel, layout }`: the detections
 * kept, the size the page was read at, the staff space the ink showed (0 when it
 * showed none), the link model used, and the layout `build` makes.
 */

import build from '#msq/omr/frontEnd/build.js'
import detectPage from '#msq/omr/detector/detectPage.js'
import dropFingerings from '#msq/omr/detector/dropFingerings.js'

export default async function readPageLayout (image, { models, meta, cuts = null, onProgress } = {}) {
  const detected = await detectPage(image.data, image.width, image.height, models, meta, { onProgress })
  const detections = dropFingerings(detected.dets)
  const layout = build(detections, image.width, image.height, {
    gray: image,
    cuts,
    linksModel: meta.links
  })
  return { detections, imgsz: detected.imgsz, ink: detected.ink, linksModel: meta.links, layout }
}
