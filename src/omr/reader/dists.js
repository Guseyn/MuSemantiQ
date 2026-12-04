'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function dists (r) {
  if (!('onset_beat_p' in r)) {
    return null
  }
  return { beat: r.onset_beat_p, frac: r.onset_frac_p, tup: r.tup_p ?? null }
}
