'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

export default function nextSystemFirst (L, notesOn, staff, place) {
  const st = L.staves[staff]
  if (st.system + 1 >= L.systems.length) {
    return null
  }
  const p = [ ...place[st.system] ].find(([ , k ]) => k === staff)?.[0]
  const k = place[st.system + 1].get(p)
  if (k === undefined) {
    return null
  }
  const evs = notesOn.get(k) ?? []
  return evs.length ? evs[0] : null
}
