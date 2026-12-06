'use strict'

/**
 * ONNX Concat: the inputs one after another along `axis`.
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import createTypedArray from '#msq/omr/purejs/tensor/createTypedArray.js'
import normalizeAxis from '#msq/omr/purejs/tensor/normalizeAxis.js'

export default function concat (inputs, { axis }) {
  const parts = inputs.filter(Boolean)
  const rank = parts[0].dims.length
  const at = normalizeAxis(axis, rank)
  const dims = [ ...parts[0].dims ]
  dims[at] = parts.reduce((total, part) => total + part.dims[at], 0)
  const outer = dims.slice(0, at).reduce((product, dim) => product * dim, 1)
  const out = createTypedArray(parts[0].type, dims.reduce((product, dim) => product * dim, 1))
  let offset = 0
  for (let o = 0; o < outer; o++) {
    for (const part of parts) {
      const block = part.size / outer
      out.set(part.data.subarray(o * block, (o + 1) * block), offset)
      offset += block
    }
  }
  return [ new Tensor(parts[0].type, out, dims) ]
}
