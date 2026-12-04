'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import BAR_VOTE_FLOOR from '#msq/omr/reader/constants/barVoteFloor.js'
import maxBy from '#msq/omr/common/maxBy.js'
import METER_LENGTHS from '#msq/omr/reader/constants/meterLengths.js'
import timeLen from '#msq/omr/reader/timeLen.js'
import TIMES from '#msq/omr/vocabulary/constants/times.js'

export default function pageMeter (rd, build) {
  const L = rd.layout
  if (!L.systems.length) {
    return null
  }
  const heads = L.systems[0].staves
    .filter((k) => L.staves[k].bars.length)
    .map((k) => rd.tok.get(L.staves[k].bars[0]))
  const ds = heads
    .filter((r) => r !== undefined && 'time_p' in r)
    .map((r) => r.time_p)
  if (!ds.length) {
    return null
  }
  const p = TIMES.map((_, i) => ds.reduce((s, d) => s + d[i], 0) / ds.length)
  const meters = []
  TIMES.forEach((t, i) => {
    if (t !== null && t !== 'other') {
      meters.push([ t, timeLen(t), p[i] ])
    }
  })
  const z = meters.reduce((s, m) => s + m[2], 0) || 1
  const lengths = new Map()
  for (const [ t, ln ] of [ ...meters ].sort((a, b) => b[2] - a[2])) {
    if (!lengths.has(ln.key()) && lengths.size < METER_LENGTHS) {
      lengths.set(ln.key(), t)
    }
  }
  const runs = new Map()
  for (const [ ln, t ] of lengths) {
    runs.set(ln, build(t)[2])
  }
  const n = Math.min(...[ ...runs.values() ].map((v) => v.length))
  const fit = new Map([ ...runs.keys() ].map((ln) => [ ln, 0 ]))
  for (let i = 0; i < n; i++) {
    const best = Math.max(...[ ...runs.values() ].map((v) => v[i]))
    for (const [ ln, v ] of runs) {
      fit.set(ln, fit.get(ln) + Math.max(v[i] - best, BAR_VOTE_FLOOR))
    }
  }
  return maxBy(
    meters.filter((m) => fit.has(m[1].key())),
    (m) => Math.log(Math.max(m[2] / z, 1e-9)) + fit.get(m[1].key())
  )[0]
}
