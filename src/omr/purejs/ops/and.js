'use strict'

/**
 * ONNX and: logical and of two bools, with broadcasting.
 */

import createBinaryOp from '#msq/omr/purejs/ops/createBinaryOp.js'

export default createBinaryOp((a, b) => a && b ? 1 : 0)
