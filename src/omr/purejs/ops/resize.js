'use strict'

/**
 * ONNX Resize, nearest neighbour, for the last two axes, as the detector uses
 * it (`asymmetric` coordinates, `floor` rounding): each output pixel takes the
 * input pixel at floor(out / scale). The size comes from `sizes`, or from
 * `scales` times the input's size.
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import createTypedArray from '#msq/omr/purejs/tensor/createTypedArray.js'
import toNumbers from '#msq/omr/purejs/tensor/toNumbers.js'

export default function resize ([ x, , scalesTensor, sizesTensor ], attributes) {
  const mode = attributes.mode || 'nearest'
  const transform = attributes.coordinate_transformation_mode || 'half_pixel'
  const rounding = attributes.nearest_mode || 'round_prefer_floor'
  if (mode !== 'nearest' || transform !== 'asymmetric' || rounding !== 'floor') {
    throw new Error(`pure-JS runtime: Resize ${mode}, ${transform}, ${rounding} is not supported`)
  }
  const rank = x.dims.length
  const scales = scalesTensor && scalesTensor.size > 0 ? toNumbers(scalesTensor) : null
  const dims = sizesTensor && sizesTensor.size > 0
    ? toNumbers(sizesTensor)
    : x.dims.map((dim, axis) => Math.floor(dim * scales[axis]))
  if (dims.slice(0, rank - 2).some((dim, axis) => dim !== x.dims[axis])) {
    throw new Error('pure-JS runtime: Resize of other axes than the last two is not supported')
  }
  const scaleY = scales ? scales[rank - 2] : dims[rank - 2] / x.dims[rank - 2]
  const scaleX = scales ? scales[rank - 1] : dims[rank - 1] / x.dims[rank - 1]
  const [ inHeight, inWidth ] = x.dims.slice(rank - 2)
  const [ outHeight, outWidth ] = dims.slice(rank - 2)
  const planes = x.size / (inHeight * inWidth)
  const out = createTypedArray(x.type, planes * outHeight * outWidth)
  const sourceColumn = new Int32Array(outWidth)
  for (let ox = 0; ox < outWidth; ox++) sourceColumn[ox] = Math.min(Math.floor(ox / scaleX), inWidth - 1)
  for (let p = 0; p < planes; p++) {
    for (let oy = 0; oy < outHeight; oy++) {
      const iy = Math.min(Math.floor(oy / scaleY), inHeight - 1)
      const inRow = (p * inHeight + iy) * inWidth
      const outRow = (p * outHeight + oy) * outWidth
      for (let ox = 0; ox < outWidth; ox++) out[outRow + ox] = x.data[inRow + sourceColumn[ox]]
    }
  }
  return [ new Tensor(x.type, out, dims) ]
}
