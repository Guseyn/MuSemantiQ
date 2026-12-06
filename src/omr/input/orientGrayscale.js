'use strict'

/**
 * A grayscale image turned the way an EXIF orientation (1 to 8) says it is
 * meant to be seen: 3 is upside down, 6 and 8 are on their sides, the even ones
 * are mirrored. Orientation 1 gives the image back as it is.
 */

import createGrayscaleImage from '#msq/omr/input/createGrayscaleImage.js'

export default function orientGrayscale (image, orientation) {
  if (!orientation || orientation === 1) {
    return image
  }
  const { width, height, data } = image
  const sideways = orientation >= 5
  const turned = createGrayscaleImage(sideways ? height : width, sideways ? width : height)
  const outWidth = turned.width
  const outHeight = turned.height
  for (let y = 0; y < outHeight; y++) {
    for (let x = 0; x < outWidth; x++) {
      let sourceX
      let sourceY
      switch (orientation) {
        case 2: sourceX = width - 1 - x; sourceY = y; break
        case 3: sourceX = width - 1 - x; sourceY = height - 1 - y; break
        case 4: sourceX = x; sourceY = height - 1 - y; break
        case 5: sourceX = y; sourceY = x; break
        case 6: sourceX = y; sourceY = height - 1 - x; break
        case 7: sourceX = width - 1 - y; sourceY = height - 1 - x; break
        default: sourceX = width - 1 - y; sourceY = x; break
      }
      turned.data[y * outWidth + x] = data[sourceY * width + sourceX]
    }
  }
  return turned
}
