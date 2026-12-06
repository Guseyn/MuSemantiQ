'use strict'

/**
 * How well ink points line up along lines at `degrees` from the horizontal
 * (counterclockwise, as seen): the points are projected across that direction
 * into one-pixel bins, and the score is the sum of the squared bin counts. Staff
 * lines make it peak sharply at their angle.
 */
export default function scoreLineAngle ({ xs, ys }, degrees, size) {
  const radians = degrees * Math.PI / 180
  const sin = Math.sin(radians)
  const cos = Math.cos(radians)
  const bins = new Float64Array(size * 2 + 1)
  for (let index = 0; index < xs.length; index++) {
    const bin = Math.round(ys[index] * cos + xs[index] * sin) + size
    bins[bin]++
  }
  let score = 0
  for (const count of bins) {
    score += count * count
  }
  return score
}
