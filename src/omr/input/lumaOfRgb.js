'use strict'

/**
 * The gray of a colour, by the ITU-R 601 weights (0.299, 0.587, 0.114), in
 * fixed point and rounded, as most image libraries compute it.
 */
export default function lumaOfRgb (red, green, blue) {
  return (red * 19595 + green * 38470 + blue * 7471 + 0x8000) >> 16
}
