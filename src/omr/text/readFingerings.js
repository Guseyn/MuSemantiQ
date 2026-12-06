'use strict'

/**
 * The digits printed over (or under) the notes one by one, fingerings, read as
 * text labels on their notes: what MSQ writes `with text "3" above`.
 *
 * The detector reads such a digit as a tuplet number, and `fingeringDigits`
 * tells them apart: digits over the first or last note of a beamed group of
 * three or more, or over two neighbouring notes, one each, are fingerings, not
 * tuplets (`dropFingerings` takes them out before the music is read). The
 * detector has no class for the digit's value, so each is cut out of the page,
 * a little wider than its box, and read as digits by tesseract, as
 * `readMultiRestCounts` reads a count. A fingering is 0 to 5; anything else,
 * or a digit read with less confidence than `MIN_CONFIDENCE`, is left out.
 *
 * `fingerings` are the detections `fingeringDigits` named (`{ xyxy }`, in page
 * pixels), `placed` is `listPlacedEvents`'s. Returns labels, as
 * `placeTextOfPage` makes them, marked `fingering`:
 * `[ { event, text, placement, confidence, fingering: true } ]`,
 * on the event of the nearest stave whose x is nearest the digit's middle,
 * within `REACH` staff spaces.
 *
 * Only on a page with a staff space of `SMALLEST_SPACE` pixels or more: on a
 * smaller one (a phone photo of a page, say) a fingering is a few pixels
 * tall, and tesseract guesses at it. The digits are still not tuplets there;
 * they are only not written.
 */

import prepareImageForText from '#msq/omr/text/prepareImageForText.js'
import cropForDigits from '#msq/omr/text/cropForDigits.js'

const MIN_CONFIDENCE = 0.5
const REACH = 1.2 // staff spaces from the digit's middle to its note's
const MARGIN = 0.3 // staff spaces around the digit's box
const SMALLEST_SPACE = 8 // pixels

export default function readFingerings (image, layout, placed, fingerings, textReader) {
  const sp = layout.sp || 10
  const labels = []
  if (sp < SMALLEST_SPACE) {
    return labels
  }
  for (const { xyxy } of fingerings) {
    const middleX = (xyxy[0] + xyxy[2]) / 2
    const middleY = (xyxy[1] + xyxy[3]) / 2
    const staff = nearestStaff(layout.staves, middleY)
    if (staff < 0) {
      continue
    }
    const event = placed.events
      .filter((one) => one.staff === staff && Math.abs(one.x - middleX) <= REACH * sp)
      .sort((one, other) => Math.abs(one.x - middleX) - Math.abs(other.x - middleX))[0]
    if (!event) {
      continue
    }
    const crop = cropForDigits(image,
      Math.max(0, Math.round(xyxy[0] - MARGIN * sp)), Math.max(0, Math.round(xyxy[1] - MARGIN * sp)),
      Math.min(image.width, Math.round(xyxy[2] + MARGIN * sp)), Math.min(image.height, Math.round(xyxy[3] + MARGIN * sp)))
    if (!crop) {
      continue
    }
    const best = textReader.readWords(prepareImageForText(crop, { sp, staves: [], syms: [] }), { digits: true }).flat()
      .filter((word) => /^[0-5]$/.test(word.text) && word.confidence >= MIN_CONFIDENCE)
      .sort((one, other) => other.confidence - one.confidence)[0]
    if (best) {
      const above = middleY < layout.staves[staff].y0
      labels.push({ event: event.id, text: best.text, placement: above ? 'above' : 'below', confidence: best.confidence, fingering: true })
    }
  }
  return labels
}

function nearestStaff (staves, y) {
  let best = -1
  let bestDistance = Infinity
  staves.forEach((stave, index) => {
    const distance = y < stave.y0 ? stave.y0 - y : (y > stave.y1 ? y - stave.y1 : 0)
    if (distance < bestDistance) {
      best = index
      bestDistance = distance
    }
  })
  return best
}
