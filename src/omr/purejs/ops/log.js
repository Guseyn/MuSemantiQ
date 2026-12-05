'use strict'

/**
 * ONNX log: the natural logarithm, element by element.
 */

import createUnaryOp from '#msq/omr/purejs/ops/createUnaryOp.js'

export default createUnaryOp((x) => Math.log(x))
