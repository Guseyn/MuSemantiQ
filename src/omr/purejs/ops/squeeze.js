'use strict'

/**
 * ONNX Squeeze: the axes of size 1 at `axes` taken out, or all of them.
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import toNumbers from '#msq/omr/purejs/tensor/toNumbers.js'
import normalizeAxis from '#msq/omr/purejs/tensor/normalizeAxis.js'

export default function squeeze ([ x, axesTensor ], { axes: axesAttribute }) {
  const given = axesTensor ? toNumbers(axesTensor) : axesAttribute
  const axes = given
    ? new Set(given.map((axis) => normalizeAxis(axis, x.dims.length)))
    : new Set(x.dims.flatMap((dim, axis) => dim === 1 ? [ axis ] : []))
  return [ new Tensor(x.type, x.data, x.dims.filter((dim, axis) => !axes.has(axis))) ]
}
