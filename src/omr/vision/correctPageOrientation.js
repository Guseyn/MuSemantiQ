'use strict'

/**
 * A page turned upright: on its side when it was photographed or scanned
 * sideways, and straightened when it is a little crooked.
 *
 * Both come from the staff lines, which are the longest lines on a page of
 * music. The ink of a small copy of the page is projected along every angle
 * within `maxSkew` degrees of level, once as it is and once turned a quarter;
 * the lines show up as the sharpest projection. When the quarter-turned page
 * lines up much better, the page is turned a quarter clockwise; then it is
 * turned back by the angle of its lines.
 *
 * Which way up a page is cannot be told from the lines alone: a page upside
 * down, or turned the other quarter, is left so (the recognizer will be able
 * to tell; see the OMR plan).
 *
 * Returns `{ image, quarterTurns, skew }`: the upright image, 0 or 1 quarter
 * turns made, and the angle of the lines it was straightened by, in degrees.
 */

import downsampleGrayscale from '#msq/omr/vision/downsampleGrayscale.js'
import collectInkPoints from '#msq/omr/vision/collectInkPoints.js'
import findLineAngle from '#msq/omr/vision/findLineAngle.js'
import rotateGrayscale from '#msq/omr/vision/rotateGrayscale.js'
import orientGrayscale from '#msq/omr/input/orientGrayscale.js'

const SIDEWAYS_MARGIN = 1.5

export default function correctPageOrientation (image, { maxSkew = 5, minSkew = 0.05 } = {}) {
  const { image: small } = downsampleGrayscale(image, 1000)
  const points = collectInkPoints(small)
  if (points.xs.length === 0) {
    return { image, quarterTurns: 0, skew: 0 }
  }
  const size = small.width + small.height
  const level = findLineAngle(points, size, maxSkew)
  const sideways = findLineAngle({ xs: points.ys, ys: points.xs }, size, maxSkew)
  let upright = image
  let quarterTurns = 0
  let skew = level.degrees
  if (sideways.score > level.score * SIDEWAYS_MARGIN) {
    // Orientation 6 is a quarter turn clockwise. The angle was found with x and y swapped, a mirror of that turn, so it changes sign.
    upright = orientGrayscale(image, 6)
    quarterTurns = 1
    skew = -sideways.degrees
  }
  if (Math.abs(skew) >= minSkew) {
    upright = rotateGrayscale(upright, -skew)
  } else {
    skew = 0
  }
  return { image: upright, quarterTurns, skew }
}
