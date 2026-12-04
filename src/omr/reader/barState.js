'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function barState (rd, staff, bar, prev) {
  const r = rd.tok.get(rd.layout.staves[staff].bars[bar])
  const state = { ...prev }
  if (r !== undefined && 'key' in r) {
    for (const k of [ 'key', 'time', 'clef' ]) {
      if (r[k].v !== null) {
        state[k] = r[k].v
      }
    }
  }
  return state
}
