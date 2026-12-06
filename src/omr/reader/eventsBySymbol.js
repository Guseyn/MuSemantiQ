'use strict'

/**
 * The events read from each symbol (the first, when it was copied).
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function eventsBySymbol (built) {
  const out = new Map()
  for (const measures of built) {
    for (const m of measures) {
      for (const st of m.staves) {
        for (const evs of st?.voices.values() ?? []) {
          for (const e of evs) {
            if (e.si >= 0 && !e.copied && !out.has(e.si)) {
              out.set(e.si, e)
            }
          }
        }
      }
    }
  }
  return out
}
