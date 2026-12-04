'use strict'

/**
 * The angle, in degrees from the horizontal and counterclockwise as seen, at
 * which the ink points line up best, within `maxDegrees` of level: a coarse
 * search, then a fine one around the best coarse angle. Returns `{ degrees,
 * score }`.
 */

import scoreLineAngle from '#msq/omr/vision/scoreLineAngle.js'

export default function findLineAngle (points, size, maxDegrees) {
  let best = { degrees: 0, score: scoreLineAngle(points, 0, size) }
  const search = (from, to, step) => {
    for (let degrees = from; degrees <= to + 1e-9; degrees += step) {
      const score = scoreLineAngle(points, degrees, size)
      if (score > best.score) {
        best = { degrees, score }
      }
    }
  }
  search(-maxDegrees, maxDegrees, 0.25)
  const coarse = best.degrees
  search(coarse - 0.25, coarse + 0.25, 0.02)
  return { degrees: Math.round(best.degrees * 100) / 100, score: best.score }
}
