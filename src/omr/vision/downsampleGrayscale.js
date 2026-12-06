'use strict'

/**
 * A smaller copy of a grayscale image, each pixel the average of the block of
 * pixels it stands for, so that its longer side is at most `maxSide`. The image
 * itself when it is already that small. Returns `{ image, factor }`, `factor`
 * being how many source pixels one pixel of the copy spans.
 */

import createGrayscaleImage from '#msq/omr/input/createGrayscaleImage.js'

export default function downsampleGrayscale (image, maxSide) {
  const factor = Math.ceil(Math.max(image.width, image.height) / maxSide)
  if (factor <= 1) {
    return { image, factor: 1 }
  }
  const small = createGrayscaleImage(Math.ceil(image.width / factor), Math.ceil(image.height / factor))
  for (let y = 0; y < small.height; y++) {
    for (let x = 0; x < small.width; x++) {
      let sum = 0
      let count = 0
      const toY = Math.min(image.height, (y + 1) * factor)
      const toX = Math.min(image.width, (x + 1) * factor)
      for (let sourceY = y * factor; sourceY < toY; sourceY++) {
        for (let sourceX = x * factor; sourceX < toX; sourceX++) {
          sum += image.data[sourceY * image.width + sourceX]
          count++
        }
      }
      small.data[y * small.width + x] = Math.round(sum / count)
    }
  }
  return { image: small, factor }
}
