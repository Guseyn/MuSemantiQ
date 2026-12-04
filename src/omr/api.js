'use strict'

/**
 * Sheet music recognition: pictures of printed music as MSQ text.
 *
 *   1. `setupOmrModels(modelConfig)` loads the models, once (see its file for
 *      `modelConfig`: a folder in Node.js, a URL in a browser).
 *   2. `translateImageToMsq(picture, { omrModels, … })` reads one page;
 *      `translateImagesToMsqPages(pictures, { omrModels, … })` reads several,
 *      and the pages of PDFs in a browser, into one text.
 *
 * Also here: `decodeImageToGrayscale`, which the two use to open a picture,
 * and `translateReadingToMsq`, for a reading made elsewhere.
 *
 * In Node.js only, from `#msq/omr/node/translateFilesToMsqPageFiles.js`:
 * picture files in, one MSQ file a page out. It is not exported here, so that
 * nothing here imports `node:` modules and this file runs in a browser.
 *
 * Re-exported from `src/api.js`.
 */

export { default as setupOmrModels } from '#msq/omr/setupOmrModels.js'
export { default as translateImageToMsq } from '#msq/omr/translateImageToMsq.js'
export { default as translateImagesToMsqPages } from '#msq/omr/translateImagesToMsqPages.js'
export { default as decodeImageToGrayscale } from '#msq/omr/input/decodeImageToGrayscale.js'
export { default as translateReadingToMsq } from '#msq/omr/translateReadingToMsq.js'
