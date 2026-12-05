'use strict'

/**
 * Reads how many measures each rest of several measures lasts: the number
 * printed above it. The detector finds the rest (`multiRest`) but has no class
 * for digits, so the number is read with tesseract, and only where it can be:
 * for every stave of a measure that holds such a rest, the area above the
 * stave, a few staff spaces wide around the rest, is cut out of the page,
 * made black and white (halfway between its darkest and lightest pixel; a
 * crop with little contrast has no ink, so no number, and is skipped),
 * enlarged like the page for words, and read as one line of digits. Gray
 * paper read as it is made tesseract miss a lone digit: 0.97 sure of a "4"
 * in black and white, nothing in gray.
 *
 * Reading only there, and only digits, keeps it from taking a measure number,
 * a fingering or a page number for a count, which the reading of words leaves
 * out on purpose. When the staves of a measure read different numbers, the
 * surest one is kept.
 *
 * `placed` is `listPlacedEvents`'s. Returns `[ { measure, count, confidence } ]`.
 */

import prepareImageForText from '#msq/omr/text/prepareImageForText.js'

const HALF_WIDTH = 4 // staff spaces each side of the rest
const HEIGHT = 4 // staff spaces above the stave
const MIN_CONFIDENCE = 0.5
const MIN_CONTRAST = 64

export default function readMultiRestCounts (image, layout, reading, placed, textReader) {
  const sp = layout.sp || 10
  const counts = new Map()
  reading.measures.forEach((measure, measureIndex) => {
    measure.staves.forEach((stave, staveIndex) => {
      if (!stave || !stave.multiRest) {
        return
      }
      const rest = placed.events.find((event) => event.measure === measureIndex && event.stave === staveIndex)
      const box = rest && layout.staves[rest.staff]
      if (!box) {
        return
      }
      const x0 = Math.max(0, Math.round(rest.x - HALF_WIDTH * sp))
      const x1 = Math.min(image.width, Math.round(rest.x + HALF_WIDTH * sp))
      const y1 = Math.round(box.y0 - 0.3 * sp)
      const y0 = Math.max(0, Math.round(box.y0 - HEIGHT * sp))
      if (x1 - x0 < 2 || y1 - y0 < 2) {
        return
      }
      const crop = cropImage(image, x0, y0, x1, y1)
      if (!crop) {
        return
      }
      const words = textReader.readWords(prepareImageForText(crop, { sp, staves: [], syms: [] }), { digits: true }).flat()
        .filter((word) => /^[0-9]{1,3}$/.test(word.text) && word.confidence >= MIN_CONFIDENCE)
      const best = words.sort((one, other) => other.confidence - one.confidence)[0]
      if (best && Number(best.text) > 1 && (!counts.has(measureIndex) || counts.get(measureIndex).confidence < best.confidence)) {
        counts.set(measureIndex, { measure: measureIndex, count: Number(best.text), confidence: best.confidence })
      }
    })
  })
  return [ ...counts.values() ]
}

// in black and white, with a white border: tesseract reads a word that
// touches the edge of its image badly. Null when there is no ink in it.
function cropImage (image, x0, y0, x1, y1) {
  let darkest = 255
  let lightest = 0
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const value = image.data[y * image.width + x]
      darkest = Math.min(darkest, value)
      lightest = Math.max(lightest, value)
    }
  }
  if (lightest - darkest < MIN_CONTRAST) {
    return null
  }
  const threshold = (darkest + lightest) / 2
  const margin = 10
  const width = x1 - x0 + 2 * margin
  const height = y1 - y0 + 2 * margin
  const data = new Uint8Array(width * height).fill(255)
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (image.data[y * image.width + x] < threshold) {
        data[(y - y0 + margin) * width + x - x0 + margin] = 0
      }
    }
  }
  return { data, width, height }
}
