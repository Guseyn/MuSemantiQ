'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's fingerings.js (cy there),
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

const centreY = (d) => (d.xyxy[1] + d.xyxy[3]) / 2

export default centreY
