'use strict'

/**
 * A page with its lighting evened out: a photo darker in one corner, or a scan
 * with a grey cast, becomes ink on white.
 *
 * The paper's brightness is estimated block by block: the brightest pixel of
 * each block, spread to its neighbours (so that a block covered by a beam still
 * gets paper from beside it) and smoothed. Every pixel is then divided by the
 * paper behind it. Last, the whole page is scaled so that the middle of the
 * paper is white: the brightest pixel of a block is a little brighter than the
 * paper around it, so the division leaves the paper a shade gray.
 *
 * `blockSize` is in pixels, a fortieth of the shorter side by default.
 */

import createGrayscaleImage from '#msq/omr/input/createGrayscaleImage.js'
import otsuThreshold from '#msq/omr/vision/otsuThreshold.js'

export default function flattenIllumination (image, { blockSize = null } = {}) {
  const { width, height, data } = image
  const block = blockSize || Math.max(8, Math.round(Math.min(width, height) / 40))
  const columns = Math.ceil(width / block)
  const rows = Math.ceil(height / block)
  let paper = new Float64Array(columns * rows)
  for (let y = 0; y < height; y++) {
    const row = Math.floor(y / block) * columns
    for (let x = 0; x < width; x++) {
      const at = row + Math.floor(x / block)
      const value = data[y * width + x]
      if (value > paper[at]) {
        paper[at] = value
      }
    }
  }
  paper = filterBlocks(paper, columns, rows, Math.max)
  paper = filterBlocks(paper, columns, rows, mean)
  paper = filterBlocks(paper, columns, rows, mean)

  const flat = createGrayscaleImage(width, height)
  for (let y = 0; y < height; y++) {
    const blockY = Math.min(rows - 1, Math.max(0, (y + 0.5) / block - 0.5))
    const top = Math.floor(blockY)
    const bottom = Math.min(rows - 1, top + 1)
    const fy = blockY - top
    for (let x = 0; x < width; x++) {
      const blockX = Math.min(columns - 1, Math.max(0, (x + 0.5) / block - 0.5))
      const left = Math.floor(blockX)
      const right = Math.min(columns - 1, left + 1)
      const fx = blockX - left
      const behind = (paper[top * columns + left] * (1 - fx) + paper[top * columns + right] * fx) * (1 - fy) +
        (paper[bottom * columns + left] * (1 - fx) + paper[bottom * columns + right] * fx) * fy
      flat.data[y * width + x] = Math.min(255, Math.round(255 * data[y * width + x] / Math.max(16, behind)))
    }
  }
  return whitenPaper(flat)
}

/*
  The image scaled so that the median of its paper (the pixels at or above the
  ink threshold) is 255.
*/
function whitenPaper (image) {
  const threshold = otsuThreshold(image)
  const histogram = new Uint32Array(256)
  let paperCount = 0
  for (const value of image.data) {
    histogram[value]++
    if (value >= threshold) {
      paperCount++
    }
  }
  let seen = 0
  let median = 255
  for (let value = threshold; value < 256; value++) {
    seen += histogram[value]
    if (seen * 2 >= paperCount) {
      median = value
      break
    }
  }
  if (median >= 255 || median < 128) {
    return image
  }
  const scale = 255 / median
  for (let index = 0; index < image.data.length; index++) {
    image.data[index] = Math.min(255, Math.round(image.data[index] * scale))
  }
  return image
}

function mean (...values) {
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

/*
  Each block replaced by `combine` of itself and its eight neighbours that exist.
*/
function filterBlocks (blocks, columns, rows, combine) {
  const filtered = new Float64Array(blocks.length)
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const around = []
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx
          const ny = y + dy
          if (nx >= 0 && ny >= 0 && nx < columns && ny < rows) {
            around.push(blocks[ny * columns + nx])
          }
        }
      }
      filtered[y * columns + x] = combine(...around)
    }
  }
  return filtered
}
