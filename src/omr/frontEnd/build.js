'use strict'

/**
 * The page's layout from its detections. `gray`: the page ({ data
 * (Uint8Array), width, height }), with which the ink decides staves, bars
 * and systems. `cuts`: bar lines to add per system (its top staff's index),
 * found by the revision pass. `linksModel`: { w } (the links weights).
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import assign from '#msq/omr/frontEnd/assign.js'
import boxStaves from '#msq/omr/frontEnd/boxStaves.js'
import buildSystems from '#msq/omr/frontEnd/buildSystems.js'
import CAND_SKIP from '#msq/omr/frontEnd/constants/candSkip.js'
import fillGaps from '#msq/omr/frontEnd/fillGaps.js'
import inkMask from '#msq/omr/frontEnd/inkMask.js'
import inkStaves from '#msq/omr/frontEnd/inkStaves.js'
import iou from '#msq/omr/frontEnd/iou.js'
import merge from '#msq/omr/frontEnd/merge.js'
import snapBars from '#msq/omr/frontEnd/snapBars.js'
import unframe from '#msq/omr/frontEnd/unframe.js'

export default function build (
  dets,
  width,
  height,
  { gray = null, cands = null, cuts = null, linksModel = null } = {}
) {
  const page = gray ? unframe(gray) : null
  const syms = merge(dets)
  let staves = page ? inkStaves(page, syms) : null
  const mask = page ? inkMask(page) : null
  const inkPath = Boolean(staves?.length)
  let systems
  if (inkPath) {
    systems = buildSystems(syms, staves, mask, true, page, linksModel, cuts)
  } else {
    staves = boxStaves(syms)
    fillGaps(syms, staves)
    snapBars(syms, staves)
    systems = buildSystems(syms, staves, mask, false, page, linksModel, cuts)
  }
  assign(syms, staves)
  if (cands?.length) {
    const added = []
    for (const c of merge(cands, dets.length)) {
      if (
        CAND_SKIP.has(c.fam) ||
        syms.some((o) => o.fam === c.fam && iou(o.box, c.box) >= 0.3)
      ) {
        continue
      }
      c.i = syms.length
      c.cand = true
      syms.push(c)
      added.push(c)
    }
    assign(syms, staves, added)
  }
  const sps = staves.map((st) => st.sp).sort((a, b) => a - b)
  const sp = sps.length ? sps[sps.length >> 1] : 10
  return { syms, staves, systems, sp, width, height, ink: inkPath, mask, page }
}
