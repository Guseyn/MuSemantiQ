'use strict'

/**
 * ONNX sigmoid: 1 / (1 + e^−x), element by element.
 */

import createUnaryOp from '#msq/omr/purejs/ops/createUnaryOp.js'

export default createUnaryOp((x) => 1 / (1 + Math.exp(-x)))
