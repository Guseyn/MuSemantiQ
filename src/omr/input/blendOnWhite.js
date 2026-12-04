'use strict'

/**
 * A gray seen through `alpha` (0 transparent … 255 opaque) on white paper:
 * what shows of a transparent page is the paper, not black.
 */
export default function blendOnWhite (gray, alpha) {
  return Math.round((gray * alpha + 255 * (255 - alpha)) / 255)
}
