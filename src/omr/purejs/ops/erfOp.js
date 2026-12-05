'use strict'

/**
 * ONNX Erf: the error function, element by element.
 */

import createUnaryOp from '#msq/omr/purejs/ops/createUnaryOp.js'
import erf from '#msq/omr/purejs/ops/erf.js'

export default createUnaryOp(erf)
