'use strict'

/**
 * ONNX abs: the absolute value, element by element.
 */

import createUnaryOp from '#msq/omr/purejs/ops/createUnaryOp.js'

export default createUnaryOp((x) => Math.abs(x))
