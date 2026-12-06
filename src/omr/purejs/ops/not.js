'use strict'

/**
 * ONNX not: logical not of a bool, element by element.
 */

import createUnaryOp from '#msq/omr/purejs/ops/createUnaryOp.js'

export default createUnaryOp((x) => x ? 0 : 1)
