'use strict'

/**
 * ONNX Unsqueeze: axes of size 1 put in at `axes` (an input from opset 13).
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import toNumbers from '#msq/omr/purejs/tensor/toNumbers.js'
import normalizeAxis from '#msq/omr/purejs/tensor/normalizeAxis.js'

export default function unsqueeze ([ x, axesTensor ], { axes: axesAttribute }) {
  const rank = x.dims.length + (axesTensor ? axesTensor.size : axesAttribute.length)
  const axes = (axesTensor ? toNumbers(axesTensor) : axesAttribute).map((axis) => normalizeAxis(axis, rank)).sort((a, b) => a - b)
  const dims = [ ...x.dims ]
  for (const axis of axes) dims.splice(axis, 0, 1)
  return [ new Tensor(x.type, x.data, dims) ]
}
