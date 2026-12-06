'use strict'

/**
 * Starts tesseract, the OCR that reads the printed words of a page, from its
 * three files as bytes and text (src/omr/model/tesseract/, fetched by
 * `npm run omr:fetch-models`):
 *
 *   - `coreScript`: tesseract-core-simd-lstm.js, as text. It is Emscripten's
 *     glue, a classic script, not a module, so it is evaluated here as the body
 *     of a function. In Node.js it needs `require` (for fs, path and crypto),
 *     which the Node opener passes; a browser passes none.
 *   - `wasm`: tesseract-core-simd-lstm.wasm, given to the glue as bytes, so it
 *     never fetches anything by itself and works the same everywhere.
 *   - `traineddata`: the English model, eng.traineddata, already unzipped.
 *
 * Returns `{ readWords, close }`. `readWords({ data, width, height })` reads a
 * grayscale image and returns its lines of words, each word with its text,
 * confidence (0 to 1) and box `[ x0, y0, x1, y1 ]` in pixels of that image.
 * It reads in sparse text mode: as much text as it can find, in no particular
 * order, which is what a page of music is. With `{ digits: true }` it reads
 * the image as one line of digits instead: a small crop holding a number,
 * like the count above a rest of several measures, which sparse mode often
 * passes over when the number is a single digit.
 */

const LSTM_ONLY = 1
const SPARSE_TEXT = '11'
const SINGLE_LINE = '7'
const DIGITS = '0123456789'
const LINE = 2 // RIL_TEXTLINE
const WORD = 3 // RIL_WORD

export default async function openTextReader ({ coreScript, wasm, traineddata, require = undefined }) {
  // eslint-disable-next-line no-new-func
  const createCore = new Function('require', '__filename', '__dirname', 'module', 'exports', `${coreScript}\nreturn TesseractCore`)(
    require, require ? 'tesseract-core-simd-lstm.js' : undefined, require ? '.' : undefined, undefined, undefined
  )
  const core = await createCore({ wasmBinary: wasm, print: () => {}, printErr: () => {} })
  core.FS.writeFile('/eng.traineddata', traineddata)
  const api = new core.TessBaseAPI()
  if (api.Init(null, 'eng', LSTM_ONLY) !== 0) {
    throw new Error('tesseract could not load its English model (eng.traineddata)')
  }
  api.SetVariable('tessedit_pageseg_mode', SPARSE_TEXT)

  function readWords ({ data, width, height }, { digits = false } = {}) {
    if (digits) {
      api.SetVariable('tessedit_pageseg_mode', SINGLE_LINE)
      api.SetVariable('tessedit_char_whitelist', DIGITS)
    }
    try {
      return recognize(data, width, height)
    } finally {
      if (digits) {
        api.SetVariable('tessedit_pageseg_mode', SPARSE_TEXT)
        api.SetVariable('tessedit_char_whitelist', '')
      }
    }
  }

  function recognize (data, width, height) {
    const header = new TextEncoder().encode(`P5\n${width} ${height}\n255\n`)
    const pgm = new Uint8Array(header.length + width * height)
    pgm.set(header)
    pgm.set(data, header.length)
    core.FS.writeFile('/input', pgm)
    if (api.SetImageFile(1, 0) === 1) {
      throw new Error('tesseract could not read the page')
    }
    api.Recognize(null)
    const lines = []
    const iterator = api.GetIterator()
    iterator.Begin()
    do {
      const text = iterator.GetUTF8Text(WORD)
      if (!text || !text.trim()) {
        continue
      }
      if (lines.length === 0 || iterator.IsAtBeginningOf(LINE)) {
        lines.push([])
      }
      const box = iterator.getBoundingBox(WORD)
      lines[lines.length - 1].push({
        text: text.trim(),
        confidence: iterator.Confidence(WORD) / 100,
        box: [ box.x0, box.y0, box.x1, box.y1 ]
      })
    } while (iterator.Next(WORD))
    core.FS.unlink('/input')
    return lines.filter((line) => line.length > 0)
  }

  function close () {
    api.End()
  }

  return { readWords, close }
}
