'use strict'

/**
 * ONNX mul: a × b, with broadcasting.
 */

import createBinaryOp from '#msq/omr/purejs/ops/createBinaryOp.js'

export default createBinaryOp((a, b) => a * b)
