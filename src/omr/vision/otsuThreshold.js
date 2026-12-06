'use strict'

/**
 * The gray that best splits an image into ink and paper (Otsu's method): the
 * threshold under which a pixel is ink.
 */
export default function otsuThreshold (image) {
  const histogram = new Float64Array(256)
  for (const value of image.data) {
    histogram[value]++
  }
  const total = image.data.length
  let sumAll = 0
  for (let value = 0; value < 256; value++) {
    sumAll += value * histogram[value]
  }
  let below = 0
  let sumBelow = 0
  let best = 0
  let threshold = 128
  for (let value = 0; value < 256; value++) {
    below += histogram[value]
    if (below === 0 || below === total) {
      continue
    }
    sumBelow += value * histogram[value]
    const above = total - below
    const meanBelow = sumBelow / below
    const meanAbove = (sumAll - sumBelow) / above
    const between = below * above * (meanBelow - meanAbove) ** 2
    if (between > best) {
      best = between
      threshold = value + 1
    }
  }
  return threshold
}
