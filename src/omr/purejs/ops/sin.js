'use strict'

/**
 * ONNX sin: the sine, element by element.
 */

import createUnaryOp from '#msq/omr/purejs/ops/createUnaryOp.js'

export default createUnaryOp((x) => Math.sin(x))
