'use strict'

/**
 * A synthetic page of music for the vision tests: white, with systems of five
 * staff lines and some note heads and stems on them, all drawn at `degrees`
 * from the horizontal (counterclockwise as seen), straight onto the pixels, so
 * that the code that finds the angle is not checked against its own rotation.
 * `light(x, y)` (1 by default) darkens it, as uneven lighting would.
 */

import createGrayscaleImage from '#msq/omr/input/createGrayscaleImage.js'

export default function drawStaffPage ({ width = 600, height = 800, degrees = 0, light = () => 1 } = {}) {
  const image = createGrayscaleImage(width, height)
  const slope = Math.tan(degrees * Math.PI / 180)
  const centreX = width / 2
  const ink = (x, y) => {
    const px = Math.round(x)
    const py = Math.round(y)
    if (px >= 0 && py >= 0 && px < width && py < height) {
      image.data[py * width + px] = 0
    }
  }
  // A point (x, y) of the level page, where it lands on the turned one.
  const turned = (x, y) => [ x, y - slope * (x - centreX) ]
  for (let system = 0; system < 6; system++) {
    const top = 80 + system * 120
    for (let line = 0; line < 5; line++) {
      for (let x = 40; x < width - 40; x += 0.5) {
        for (let thickness = 0; thickness < 2; thickness++) {
          ink(...turned(x, top + line * 12 + thickness))
        }
      }
    }
    for (let note = 0; note < 12; note++) {
      const x = 80 + note * 40
      const y = top + 6 * ((note * 5) % 9)
      for (let dx = -6; dx <= 6; dx++) {
        for (let dy = -4; dy <= 4; dy++) {
          if ((dx / 6) ** 2 + (dy / 4) ** 2 <= 1) {
            ink(...turned(x + dx, y + dy))
          }
        }
      }
      for (let dy = 0; dy < 36; dy++) {
        ink(...turned(x + 6, y - dy))
      }
    }
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      image.data[y * width + x] = Math.round(image.data[y * width + x] * light(x, y))
    }
  }
  return image
}
