'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's fingerings.js (cx there),
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

const centreX = (d) => (d.xyxy[0] + d.xyxy[2]) / 2

export default centreX
