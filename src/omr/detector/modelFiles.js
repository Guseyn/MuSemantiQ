'use strict'

/**
 * File names of the graphs a detector size needs.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's runtime.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import MODEL_FILES from '#msq/omr/detector/constants/modelFiles.js'

export default function modelFiles (size) {
  return {
    trunk: MODEL_FILES.trunk(size),
    verifier: MODEL_FILES.verifier(size),
    evidence: MODEL_FILES.evidence(),
  }
}
