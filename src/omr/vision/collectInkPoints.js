'use strict'

/**
 * The positions of the ink pixels of an image, as two arrays of coordinates,
 * at most about `limit` of them (taken evenly when there are more).
 */

import otsuThreshold from '#msq/omr/vision/otsuThreshold.js'

export default function collectInkPoints (image, limit = 200000) {
  const threshold = otsuThreshold(image)
  let count = 0
  for (const value of image.data) {
    if (value < threshold) {
      count++
    }
  }
  const step = Math.max(1, Math.ceil(count / limit))
  const xs = []
  const ys = []
  let seen = 0
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      if (image.data[y * image.width + x] < threshold && seen++ % step === 0) {
        xs.push(x)
        ys.push(y)
      }
    }
  }
  return { xs, ys }
}
