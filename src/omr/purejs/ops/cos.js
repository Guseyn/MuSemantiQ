'use strict'

/**
 * ONNX cos: the cosine, element by element.
 */

import createUnaryOp from '#msq/omr/purejs/ops/createUnaryOp.js'

export default createUnaryOp((x) => Math.cos(x))
