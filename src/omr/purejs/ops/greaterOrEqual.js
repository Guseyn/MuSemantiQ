'use strict'

/**
 * ONNX greaterOrEqual: whether a ≥ b, as a bool, with broadcasting.
 */

import createBinaryOp from '#msq/omr/purejs/ops/createBinaryOp.js'

export default createBinaryOp((a, b) => a >= b ? 1 : 0, () => 'bool')
