'use strict'

/**
 * Ink pixels of a page (0/1), frame excluded.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's ink.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import dark from '#msq/omr/frontEnd/dark.js'
import unframe from '#msq/omr/frontEnd/unframe.js'

export default function inkMask (img) {
  return dark(unframe(img))
}
