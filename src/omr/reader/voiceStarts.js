'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import ZERO from '#msq/omr/common/constants/zero.js'

export default function voiceStarts (evs, mrestLen) {
  const starts = []
  let pos = ZERO
  let end = ZERO
  let root = ZERO
  for (const e of evs) {
    if (e.kind === 'gap') {
      starts.push(null)
      pos = pos.add(e.dur)
    } else if (e.chord) {
      starts.push(root)
    } else {
      starts.push(pos)
      root = pos
      pos = pos.add(e.kind === 'mrest' ? mrestLen : e.dur)
      if (pos.gt(end)) {
        end = pos
      }
    }
  }
  return [ starts, end ]
}
