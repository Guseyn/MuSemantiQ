'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js (makeStaff there),
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function makeStaffFromBoxes (fields) {
  return {
    bars: fields.bars,
    sp: fields.sp,
    y0: fields.y0,
    y1: fields.y1,
    x0: fields.x0,
    x1: fields.x1,
    system: -1,
    pos: -1,
    lineX0: null,
    get mid () {
      return (this.y0 + this.y1) / 2
    },
  }
}
