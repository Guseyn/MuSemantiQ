'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import findStaves from '#msq/omr/frontEnd/findStaves.js'
import STAFF_PAPER_TOL from '#msq/omr/frontEnd/constants/staffPaperTol.js'

export default function lineStarts (gray, staves) {
  const found = findStaves(gray.data, gray.width, gray.height, {
    paperTol: STAFF_PAPER_TOL,
  }).staves
  for (const st of staves) {
    const near = found.filter(
      (f) => Math.abs((f.top + f.bottom) / 2 - st.mid) < st.sp
    )
    if (near.length) {
      st.lineX0 = near[0].x0
    }
  }
}
