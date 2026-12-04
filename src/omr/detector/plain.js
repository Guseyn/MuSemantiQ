'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's runtime.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

const plain = (t) => ({ data: t.data, dims: t.dims, tensor: t })

export default plain
