'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import ACC_ANCHOR from '#msq/omr/reader/constants/accAnchor.js'
import ACCID_ALTER from '#msq/omr/reader/constants/accidAlter.js'
import ACCID_XML from '#msq/omr/reader/constants/accidXml.js'
import ALTER_KEEP_P from '#msq/omr/reader/constants/alterKeepP.js'
import clsOf from '#msq/omr/reader/clsOf.js'
import cmpTuple from '#msq/omr/common/cmpTuple.js'
import fam from '#msq/omr/reader/fam.js'
import USER_ACCID from '#msq/omr/reader/constants/userAccid.js'

export default function decodeAlters (rd, syms, evs, sp) {
  const L = rd.layout
  const heads = evs.filter((e) => e.kind === 'note' && !e.unpitched)
  const pairs = []
  for (const s of syms) {
    const c = clsOf(rd, s.i)
    const kind = c.slice('accid_'.length)
    if (fam(c) !== 'accid' || !(kind in ACCID_ALTER)) {
      continue
    }
    const ay = s.cy + (ACC_ANCHOR[kind] ?? 0) * sp
    for (const e of heads) {
      const h = L.syms[e.si]
      const gap = h.box[0] - s.box[2]
      const dy = Math.abs(h.cy - ay)
      if (-0.5 * sp < gap && gap < 5 * sp && dy < 0.4 * sp) {
        pairs.push([
          (3 * dy) / sp + Math.max(0, gap) / sp,
          s.i,
          e.si,
          ACCID_ALTER[kind],
          kind,
        ])
      }
    }
  }
  pairs.sort(cmpTuple)
  const glyph = new Map()
  const used = new Set()
  for (const [ , gi, ei, alt, kind ] of pairs) {
    if (used.has(gi) || glyph.has(ei)) {
      continue
    }
    used.add(gi)
    glyph.set(ei, [ alt, kind ])
  }
  // alterations set by hand act as a glyph written before the note ("key":
  // as the key signature, whatever glyph was read)
  for (const e of heads) {
    const a = rd.tok.get(e.si).alter
    if (a?.user) {
      glyph.delete(e.si)
      if (a.v !== 'key') {
        glyph.set(e.si, [ a.v, USER_ACCID[a.v] ])
      }
    }
  }
  const held = new Map()
  for (const e of [ ...heads ].sort(
    (a, b) => L.syms[a.si].cx - L.syms[b.si].cx
  )) {
    const line = `${e.step}${e.octave}`
    let kind = null
    let rule
    if (glyph.has(e.si)) {
      [ rule, kind ] = glyph.get(e.si)
      held.set(line, rule)
    } else if (held.has(line)) {
      rule = held.get(line)
    } else {
      continue
    }
    if (rule !== e.alter && (rd.tok.get(e.si).alter.p ?? 0) < ALTER_KEEP_P) {
      e.alter = rule
    }
    if (kind !== null && ACCID_ALTER[kind] === e.alter && kind in ACCID_XML) {
      e.accidental = ACCID_XML[kind]
    }
  }
}
