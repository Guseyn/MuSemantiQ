'use strict'

/**
 * The seven passes of an Adam7-interlaced PNG of a given size: where each one
 * starts, how far apart its pixels are, and how many columns and rows it has.
 * A pass with no pixels has none of either.
 */
const PASSES = [
  [ 0, 0, 8, 8 ], [ 4, 0, 8, 8 ], [ 0, 4, 4, 8 ], [ 2, 0, 4, 4 ],
  [ 0, 2, 2, 4 ], [ 1, 0, 2, 2 ], [ 0, 1, 1, 2 ]
]

export default function adam7Passes (width, height) {
  return PASSES.map(([ x, y, stepX, stepY ]) => ({
    x,
    y,
    stepX,
    stepY,
    columns: width > x ? Math.ceil((width - x) / stepX) : 0,
    rows: height > y ? Math.ceil((height - y) / stepY) : 0
  }))
}
