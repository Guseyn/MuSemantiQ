'use strict'

/**
 * per-token row widths of the arrays fed to the model
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's read.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

const WIDTH = {
  cls_ids: 3,
  cls_p: 3,
  geo: 13,
  dots_p: 4,
  voice_p: 4,
  grace_p: 3,
  stem_p: 3,
}

export default WIDTH
