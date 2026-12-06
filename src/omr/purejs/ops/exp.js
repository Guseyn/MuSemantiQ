'use strict'

/**
 * ONNX exp: e^x, element by element.
 */

import createUnaryOp from '#msq/omr/purejs/ops/createUnaryOp.js'

export default createUnaryOp((x) => Math.exp(x))
