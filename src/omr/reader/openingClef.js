'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function openingClef (rd, k) {
  const bars = rd.layout.staves[k].bars
  const r = bars.length ? rd.tok.get(bars[0]) : undefined
  return r && 'clef' in r ? r.clef.v : null
}
