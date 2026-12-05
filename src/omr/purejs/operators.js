'use strict'

/**
 * The ONNX ops the pure-JS runtime runs, by op type: the 44 the recognition
 * networks use (tools/omr/list-onnx-ops.mjs lists them), at opset 17.
 */

import add from '#msq/omr/purejs/ops/add.js'
import sub from '#msq/omr/purejs/ops/sub.js'
import mul from '#msq/omr/purejs/ops/mul.js'
import div from '#msq/omr/purejs/ops/div.js'
import equal from '#msq/omr/purejs/ops/equal.js'
import greater from '#msq/omr/purejs/ops/greater.js'
import greaterOrEqual from '#msq/omr/purejs/ops/greaterOrEqual.js'
import lessOrEqual from '#msq/omr/purejs/ops/lessOrEqual.js'
import and from '#msq/omr/purejs/ops/and.js'
import sigmoid from '#msq/omr/purejs/ops/sigmoid.js'
import exp from '#msq/omr/purejs/ops/exp.js'
import log from '#msq/omr/purejs/ops/log.js'
import sin from '#msq/omr/purejs/ops/sin.js'
import cos from '#msq/omr/purejs/ops/cos.js'
import abs from '#msq/omr/purejs/ops/abs.js'
import neg from '#msq/omr/purejs/ops/neg.js'
import not from '#msq/omr/purejs/ops/not.js'
import erfOp from '#msq/omr/purejs/ops/erfOp.js'
import constant from '#msq/omr/purejs/ops/constant.js'
import shape from '#msq/omr/purejs/ops/shape.js'
import cast from '#msq/omr/purejs/ops/cast.js'
import reshape from '#msq/omr/purejs/ops/reshape.js'
import unsqueeze from '#msq/omr/purejs/ops/unsqueeze.js'
import squeeze from '#msq/omr/purejs/ops/squeeze.js'
import concat from '#msq/omr/purejs/ops/concat.js'
import gather from '#msq/omr/purejs/ops/gather.js'
import slice from '#msq/omr/purejs/ops/slice.js'
import transpose from '#msq/omr/purejs/ops/transpose.js'
import expand from '#msq/omr/purejs/ops/expand.js'
import constantOfShape from '#msq/omr/purejs/ops/constantOfShape.js'
import range from '#msq/omr/purejs/ops/range.js'
import split from '#msq/omr/purejs/ops/split.js'
import where from '#msq/omr/purejs/ops/where.js'
import clip from '#msq/omr/purejs/ops/clip.js'
import conv from '#msq/omr/purejs/ops/conv.js'
import resize from '#msq/omr/purejs/ops/resize.js'
import matMul from '#msq/omr/purejs/ops/matMul.js'
import einsum from '#msq/omr/purejs/ops/einsum.js'
import softmax from '#msq/omr/purejs/ops/softmax.js'
import layerNormalization from '#msq/omr/purejs/ops/layerNormalization.js'
import reduceSum from '#msq/omr/purejs/ops/reduceSum.js'
import gatherElements from '#msq/omr/purejs/ops/gatherElements.js'
import scatterElements from '#msq/omr/purejs/ops/scatterElements.js'
import roiAlign from '#msq/omr/purejs/ops/roiAlign.js'

const OPERATORS = {
  Add: add,
  Sub: sub,
  Mul: mul,
  Div: div,
  Equal: equal,
  Greater: greater,
  GreaterOrEqual: greaterOrEqual,
  LessOrEqual: lessOrEqual,
  And: and,
  Sigmoid: sigmoid,
  Exp: exp,
  Log: log,
  Sin: sin,
  Cos: cos,
  Abs: abs,
  Neg: neg,
  Not: not,
  Erf: erfOp,
  Constant: constant,
  Shape: shape,
  Cast: cast,
  Reshape: reshape,
  Unsqueeze: unsqueeze,
  Squeeze: squeeze,
  Concat: concat,
  Gather: gather,
  Slice: slice,
  Transpose: transpose,
  Expand: expand,
  ConstantOfShape: constantOfShape,
  Range: range,
  Split: split,
  Where: where,
  Clip: clip,
  Conv: conv,
  Resize: resize,
  MatMul: matMul,
  Einsum: einsum,
  Softmax: softmax,
  LayerNormalization: layerNormalization,
  ReduceSum: reduceSum,
  GatherElements: gatherElements,
  ScatterElements: scatterElements,
  RoiAlign: roiAlign
}

export default OPERATORS
