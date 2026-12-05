'use strict'

/**
 * ONNX Conv, for 2-D images (N, C, H, W), with groups (depthwise included),
 * strides, dilations and explicit pads, as the detector uses them.
 *
 * For each output channel and each tap of the kernel (an input channel, a row
 * and a column of the kernel), the tap's weight times the input is added to
 * the whole output plane, a row at a time: the inner loop runs along one
 * output row, over the columns the tap reaches inside the input, so it has no
 * test for the border and reads both arrays in order. A 1×1 kernel of stride 1
 * is the same loop over the whole plane at once.
 */

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'

export default function conv ([ x, w, bias ], attributes) {
  const [ batches, channels, height, width ] = x.dims
  const [ outChannels, channelsPerGroup, kernelHeight, kernelWidth ] = w.dims
  const group = attributes.group || 1
  const [ strideY, strideX ] = attributes.strides || [ 1, 1 ]
  const [ dilationY, dilationX ] = attributes.dilations || [ 1, 1 ]
  const [ padTop, padLeft, padBottom, padRight ] = attributes.pads || [ 0, 0, 0, 0 ]
  if (attributes.auto_pad && attributes.auto_pad !== 'NOTSET') {
    throw new Error(`pure-JS runtime: Conv with auto_pad ${attributes.auto_pad} is not supported`)
  }
  const outHeight = Math.floor((height + padTop + padBottom - dilationY * (kernelHeight - 1) - 1) / strideY) + 1
  const outWidth = Math.floor((width + padLeft + padRight - dilationX * (kernelWidth - 1) - 1) / strideX) + 1
  const outPerGroup = outChannels / group
  const inPlane = height * width
  const outPlane = outHeight * outWidth
  const out = new Float32Array(batches * outChannels * outPlane)
  const input = x.data
  const weights = w.data
  const pointwise = kernelHeight === 1 && kernelWidth === 1 && strideY === 1 && strideX === 1 &&
    padTop === 0 && padLeft === 0 && outHeight === height && outWidth === width

  // per kernel column: the first and last output column it reaches inside the input
  const columnStart = new Int32Array(kernelWidth)
  const columnEnd = new Int32Array(kernelWidth)
  for (let kx = 0; kx < kernelWidth; kx++) {
    const offset = kx * dilationX - padLeft
    columnStart[kx] = Math.max(0, Math.ceil(-offset / strideX))
    columnEnd[kx] = Math.min(outWidth, Math.floor((width - 1 - offset) / strideX) + 1)
  }

  for (let n = 0; n < batches; n++) {
    let m = 0
    // four output channels at a time, when they share their input (no groups):
    // each input value read is used four times
    if (group === 1 && strideX === 1 && !pointwise) {
      for (; m + 4 <= outChannels; m += 4) {
        const bases = [ 0, 1, 2, 3 ].map((j) => (n * outChannels + m + j) * outPlane)
        const [ base0, base1, base2, base3 ] = bases
        if (bias) {
          for (let j = 0; j < 4; j++) out.fill(bias.data[m + j], bases[j], bases[j] + outPlane)
        }
        const weightStride = channelsPerGroup * kernelHeight * kernelWidth
        for (let c = 0; c < channelsPerGroup; c++) {
          const inBase = (n * channels + c) * inPlane
          for (let ky = 0; ky < kernelHeight; ky++) {
            const rowOffset = ky * dilationY - padTop
            for (let kx = 0; kx < kernelWidth; kx++) {
              const tap = (m * channelsPerGroup + c) * kernelHeight * kernelWidth + ky * kernelWidth + kx
              const w0 = weights[tap]
              const w1 = weights[tap + weightStride]
              const w2 = weights[tap + 2 * weightStride]
              const w3 = weights[tap + 3 * weightStride]
              const columnOffset = kx * dilationX - padLeft
              const start = columnStart[kx]
              const end = columnEnd[kx]
              for (let oy = 0; oy < outHeight; oy++) {
                const iy = oy * strideY + rowOffset
                if (iy < 0 || iy >= height) continue
                const row = oy * outWidth
                const shift = inBase + iy * width + columnOffset - row
                const o0 = base0 - shift
                const o1 = base1 - shift
                const o2 = base2 - shift
                const o3 = base3 - shift
                for (let i = shift + row + start, last = shift + row + end; i < last; i++) {
                  const value = input[i]
                  out[o0 + i] += w0 * value
                  out[o1 + i] += w1 * value
                  out[o2 + i] += w2 * value
                  out[o3 + i] += w3 * value
                }
              }
            }
          }
        }
      }
    }
    for (; m < outChannels; m++) {
      const outBase = (n * outChannels + m) * outPlane
      if (bias) out.fill(bias.data[m], outBase, outBase + outPlane)
      const firstChannel = Math.floor(m / outPerGroup) * channelsPerGroup
      for (let c = 0; c < channelsPerGroup; c++) {
        const inBase = (n * channels + firstChannel + c) * inPlane
        const weightBase = (m * channelsPerGroup + c) * kernelHeight * kernelWidth
        if (pointwise) {
          const weight = weights[weightBase]
          for (let i = 0; i < outPlane; i++) out[outBase + i] += weight * input[inBase + i]
          continue
        }
        for (let ky = 0; ky < kernelHeight; ky++) {
          const rowOffset = ky * dilationY - padTop
          for (let kx = 0; kx < kernelWidth; kx++) {
            const weight = weights[weightBase + ky * kernelWidth + kx]
            if (weight === 0) continue
            const columnOffset = kx * dilationX - padLeft
            const start = columnStart[kx]
            const end = columnEnd[kx]
            for (let oy = 0; oy < outHeight; oy++) {
              const iy = oy * strideY + rowOffset
              if (iy < 0 || iy >= height) continue
              const outRow = outBase + oy * outWidth
              const inRow = inBase + iy * width + columnOffset
              if (strideX === 1) {
                for (let ox = start; ox < end; ox++) out[outRow + ox] += weight * input[inRow + ox]
              } else {
                for (let ox = start; ox < end; ox++) out[outRow + ox] += weight * input[inRow + ox * strideX]
              }
            }
          }
        }
      }
    }
  }
  return [ new Tensor('float32', out, [ batches, outChannels, outHeight, outWidth ]) ]
}
