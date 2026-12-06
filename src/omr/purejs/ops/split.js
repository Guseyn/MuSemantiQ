'use strict'

/**
 * ONNX Split: the input cut along `axis` into the node's outputs, of the
 * sizes `split` gives, or as equal as they can be.
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import createTypedArray from '#msq/omr/purejs/tensor/createTypedArray.js'
import normalizeAxis from '#msq/omr/purejs/tensor/normalizeAxis.js'
import toNumbers from '#msq/omr/purejs/tensor/toNumbers.js'

export default function split ([ x, splitTensor ], { axis = 0, split: splitAttribute }, node) {
  const at = normalizeAxis(axis, x.dims.length)
  const count = node.outputs.length
  const length = x.dims[at]
  const sizes = splitTensor
    ? toNumbers(splitTensor)
    : splitAttribute || Array.from({ length: count }, (_, i) => Math.min(Math.ceil(length / count), length - i * Math.ceil(length / count)))
  const outer = x.dims.slice(0, at).reduce((product, dim) => product * dim, 1)
  const inner = x.dims.slice(at + 1).reduce((product, dim) => product * dim, 1)
  let first = 0
  return sizes.map((size) => {
    const dims = [ ...x.dims ]
    dims[at] = size
    const out = createTypedArray(x.type, outer * size * inner)
    for (let o = 0; o < outer; o++) {
      const from = (o * length + first) * inner
      out.set(x.data.subarray(from, from + size * inner), o * size * inner)
    }
    first += size
    return new Tensor(x.type, out, dims)
  })
}
