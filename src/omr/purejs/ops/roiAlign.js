'use strict'

/**
 * ONNX RoiAlign, average mode: for each box, an output_height × output_width
 * grid of cells over the feature map, each the mean of sampling_ratio² points
 * read by bilinear interpolation. It follows onnxruntime's implementation
 * (from Caffe2): a point more than one pixel outside the map counts as 0, a
 * point just outside is clamped to the edge, and with `half_pixel` the box is
 * moved by half a pixel.
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'

function bilinear (plane, height, width, y, x) {
  if (y < -1 || y > height || x < -1 || x > width) return 0
  if (y <= 0) y = 0
  if (x <= 0) x = 0
  let y0 = Math.floor(y)
  let x0 = Math.floor(x)
  let y1
  let x1
  if (y0 >= height - 1) {
    y1 = y0 = height - 1
    y = y0
  } else {
    y1 = y0 + 1
  }
  if (x0 >= width - 1) {
    x1 = x0 = width - 1
    x = x0
  } else {
    x1 = x0 + 1
  }
  const ly = y - y0
  const lx = x - x0
  const hy = 1 - ly
  const hx = 1 - lx
  return hy * hx * plane(y0 * width + x0) + hy * lx * plane(y0 * width + x1) +
    ly * hx * plane(y1 * width + x0) + ly * lx * plane(y1 * width + x1)
}

export default function roiAlign ([ x, rois, batchIndices ], attributes) {
  const mode = attributes.mode || 'avg'
  if (mode !== 'avg') {
    throw new Error(`pure-JS runtime: RoiAlign in ${mode} mode is not supported`)
  }
  const outHeight = attributes.output_height || 1
  const outWidth = attributes.output_width || 1
  const samplingRatio = attributes.sampling_ratio || 0
  const spatialScale = attributes.spatial_scale ?? 1
  const offset = (attributes.coordinate_transformation_mode || 'half_pixel') === 'half_pixel' ? 0.5 : 0
  const [ , channels, height, width ] = x.dims
  const boxes = rois.dims[0]
  const out = new Float32Array(boxes * channels * outHeight * outWidth)
  for (let r = 0; r < boxes; r++) {
    const batch = Number(batchIndices.data[r])
    const startX = rois.data[r * 4] * spatialScale - offset
    const startY = rois.data[r * 4 + 1] * spatialScale - offset
    const endX = rois.data[r * 4 + 2] * spatialScale - offset
    const endY = rois.data[r * 4 + 3] * spatialScale - offset
    let boxWidth = endX - startX
    let boxHeight = endY - startY
    if (!offset) {
      boxWidth = Math.max(boxWidth, 1)
      boxHeight = Math.max(boxHeight, 1)
    }
    const binHeight = boxHeight / outHeight
    const binWidth = boxWidth / outWidth
    const samplesY = samplingRatio > 0 ? samplingRatio : Math.ceil(boxHeight / outHeight)
    const samplesX = samplingRatio > 0 ? samplingRatio : Math.ceil(boxWidth / outWidth)
    const count = Math.max(samplesY * samplesX, 1)
    for (let c = 0; c < channels; c++) {
      const base = (batch * channels + c) * height * width
      const plane = (index) => x.data[base + index]
      for (let ph = 0; ph < outHeight; ph++) {
        for (let pw = 0; pw < outWidth; pw++) {
          let sum = 0
          for (let iy = 0; iy < samplesY; iy++) {
            const y = startY + ph * binHeight + (iy + 0.5) * binHeight / samplesY
            for (let ix = 0; ix < samplesX; ix++) {
              const xx = startX + pw * binWidth + (ix + 0.5) * binWidth / samplesX
              sum += bilinear(plane, height, width, y, xx)
            }
          }
          out[((r * channels + c) * outHeight + ph) * outWidth + pw] = sum / count
        }
      }
    }
  }
  return [ new Tensor('float32', out, [ boxes, channels, outHeight, outWidth ]) ]
}
