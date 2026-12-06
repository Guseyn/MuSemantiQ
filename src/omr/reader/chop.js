'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import event from '#msq/omr/reader/event.js'
import fitValue from '#msq/omr/reader/fitValue.js'
import voiceStarts from '#msq/omr/reader/voiceStarts.js'
import ZERO from '#msq/omr/common/constants/zero.js'

export default function chop (evs, cut) {
  const [ starts, end ] = voiceStarts(evs, cut)
  if (end.le(cut)) {
    return evs
  }
  const kept = []
  const dropped = []
  let root = null
  let shortened = false
  evs.forEach((e, i) => {
    const s = starts[i]
    if (e.kind === 'gap') {
      return
    }
    if (e.chord) {
      if (root === null) {
        dropped.push(e)
        return
      }
      if (shortened) {
        e.typ = root.typ
        e.dots = root.dots
        e.dur = root.dur
        e.beams = []
      }
      kept.push([ e, s ])
      return
    }
    const length = e.kind === 'mrest' ? cut : e.dur
    root = null
    shortened = false
    if (s.ge(cut)) {
      dropped.push(e)
      return
    }
    if (s.add(length).gt(cut)) {
      const fit =
        (e.kind === 'note' || e.kind === 'rest') &&
        (e.tup === 'none' || e.tup === 'other')
          ? fitValue(cut.sub(s))
          : null
      if (fit === null) {
        dropped.push(e)
        return
      }
      [ e.typ, e.dots ] = fit
      e.dur = cut.sub(s)
      e.beams = []
      shortened = true
    }
    root = e
    kept.push([ e, s ])
  })
  const out = []
  let cursor = ZERO
  for (const [ e, s ] of kept) {
    if (!e.chord) {
      if (!s.eq(cursor)) {
        out.push(
          event({
            x: e.x - 0.01,
            kind: 'gap',
            voice: e.voice,
            dur: s.sub(cursor),
          })
        )
        cursor = s
      }
      cursor = cursor.add(e.kind === 'mrest' ? cut : e.dur)
    }
    out.push(e)
  }
  const notes = out.filter((e) => e.kind === 'note')
  for (const d of dropped) {
    if (d.tieStop) {
      for (const e of [ ...notes ].reverse()) {
        if (e.tie && e.step === d.step && e.octave === d.octave) {
          e.tie = false
          break
        }
      }
    }
    for (const [ typ, num ] of d.slurs) {
      if (typ === 'stop' && notes.length) {
        const last =
          [ ...notes ].reverse().find((e) => !e.chord) ?? notes[notes.length - 1]
        const at = last.slurs.findIndex(([ t, n ]) => t === 'start' && n === num)
        if (at >= 0) {
          last.slurs.splice(at, 1)
        } else {
          last.slurs.push([ 'stop', num ])
        }
      }
    }
  }
  const heads = notes.filter((e) => !e.chord && e.grace === 'none')
  const levels = [
    ...new Set(heads.flatMap((e) => e.beams.map(([ lv ]) => lv))),
  ].sort((a, b) => a - b)
  for (const lvl of levels) {
    let group = []
    for (const e of heads) {
      const val = Object.fromEntries(e.beams)[lvl]
      if (val === 'begin' || (val === 'continue' && !group.length)) {
        group = [ e ]
        e.beams = e.beams.map(([ lv, v ]) => [ lv, lv === lvl ? 'begin' : v ])
      } else if (val === 'continue') {
        group.push(e)
      } else if (val === 'end') {
        if (!group.length) {
          e.beams = e.beams.filter(([ lv ]) => lv < lvl)
        }
        group = []
      }
    }
    if (group.length > 1) {
      const g = group[group.length - 1]
      g.beams = g.beams.map(([ lv, v ]) => [ lv, lv === lvl ? 'end' : v ])
    } else if (group.length) {
      group[0].beams = group[0].beams.filter(([ lv ]) => lv < lvl)
    }
  }
  let run = []
  for (const e of out) {
    if (
      (e.kind === 'note' || e.kind === 'rest') &&
      !e.chord &&
      e.grace === 'none'
    ) {
      if (e.tupletMark === 'start') {
        run = [ e ]
      } else if (run.length && e.tup === run[0].tup) {
        run.push(e)
        if (e.tupletMark === 'stop') {
          run = []
        }
      } else {
        run = []
      }
    }
  }
  if (run.length > 1) {
    run[run.length - 1].tupletMark = 'stop'
  } else if (run.length) {
    run[0].tupletMark = ''
  }
  return out
}
