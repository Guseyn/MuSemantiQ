'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import cmpTuple from '#msq/omr/common/cmpTuple.js'
import SHORT_RIGHT from '#msq/omr/reader/constants/shortRight.js'
import timeLen from '#msq/omr/reader/timeLen.js'
import voiceStarts from '#msq/omr/reader/voiceStarts.js'

export default function columnLengths (built) {
  const out = []
  const nCols = Math.max(0, ...built.map((ms) => ms.length))
  for (let mi = 0; mi < nCols; mi++) {
    const votes = new Map()
    const meters = new Set()
    for (const ms of built) {
      const first =
        mi < ms.length ? (ms[mi].staves.find((s) => s) ?? null) : null
      if (first === null) {
        continue
      }
      const barLen = timeLen(first.state.time)
      meters.add(barLen.key())
      const short =
        (mi === 0 && first.marks.meter) || SHORT_RIGHT.has(first.marks.right)
      for (const st of ms[mi].staves) {
        if (st === null) {
          continue
        }
        let n = barLen
        if (st.voices.size) {
          n = null
          for (const evs of st.voices.values()) {
            const end = voiceStarts(evs, barLen)[1]
            if (n === null || end.gt(n)) {
              n = end
            }
          }
        }
        const v = short || !st.voices.size ? n : n.ge(barLen) ? n : barLen
        const key = v.key()
        const entry = votes.get(key) ?? { frac: v, count: 0 }
        entry.count++
        votes.set(key, entry)
      }
    }
    if (!votes.size) {
      out.push(null)
      continue
    }
    let best = null
    for (const entry of votes.values()) {
      const k = [
        entry.count,
        meters.has(entry.frac.key()),
        -entry.frac.valueOf(),
      ]
      if (best === null || cmpTuple(k, best.k) > 0) {
        best = { k, frac: entry.frac }
      }
    }
    out.push(best.frac)
  }
  return out
}
