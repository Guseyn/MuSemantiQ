'use strict'

/**
 * ONNX Div: a ÷ b, with broadcasting. Integer tensors divide as onnxruntime
 * does, dropping the fraction (toward zero).
 */

import createBinaryOp from '#msq/omr/purejs/ops/createBinaryOp.js'

const FLOAT_TYPES = new Set([ 'float32', 'float64' ])
const divideFloats = createBinaryOp((a, b) => a / b)
const divideIntegers = createBinaryOp((a, b) => Math.trunc(a / b))

export default function div (inputs) {
  return FLOAT_TYPES.has(inputs[0].type) ? divideFloats(inputs) : divideIntegers(inputs)
}
