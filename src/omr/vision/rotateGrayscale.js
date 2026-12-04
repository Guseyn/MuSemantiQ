'use strict'

/**
 * A grayscale image turned by `degrees` counterclockwise (as seen) about its
 * centre, with bilinear sampling, on a canvas large enough to hold all of it;
 * what the turn uncovers is white.
 */

import createGrayscaleImage from '#msq/omr/input/createGrayscaleImage.js'

export default function rotateGrayscale (image, degrees) {
  if (degrees === 0) {
    return image
  }
  const radians = degrees * Math.PI / 180
  const sin = Math.sin(radians)
  const cos = Math.cos(radians)
  const { width, height, data } = image
  const turnedWidth = Math.ceil(Math.abs(width * cos) + Math.abs(height * sin))
  const turnedHeight = Math.ceil(Math.abs(width * sin) + Math.abs(height * cos))
  const turned = createGrayscaleImage(turnedWidth, turnedHeight)
  const centreX = (width - 1) / 2
  const centreY = (height - 1) / 2
  const turnedCentreX = (turnedWidth - 1) / 2
  const turnedCentreY = (turnedHeight - 1) / 2
  for (let y = 0; y < turnedHeight; y++) {
    const dy = y - turnedCentreY
    for (let x = 0; x < turnedWidth; x++) {
      const dx = x - turnedCentreX
      // Turning the picture counterclockwise means reading each pixel from clockwise of it.
      const sourceX = cos * dx - sin * dy + centreX
      const sourceY = sin * dx + cos * dy + centreY
      const left = Math.floor(sourceX)
      const top = Math.floor(sourceY)
      if (left < -1 || top < -1 || left >= width || top >= height) {
        continue
      }
      const fx = sourceX - left
      const fy = sourceY - top
      const at = (px, py) => (px < 0 || py < 0 || px >= width || py >= height) ? 255 : data[py * width + px]
      const value = (at(left, top) * (1 - fx) + at(left + 1, top) * fx) * (1 - fy) +
        (at(left, top + 1) * (1 - fx) + at(left + 1, top + 1) * fx) * fy
      turned.data[y * turnedWidth + x] = Math.round(value)
    }
  }
  return turned
}
