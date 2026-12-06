'use strict'

/**
 * read(), then again with the bar lines the first reading shows were missed.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's read.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import missedBarLines from '#msq/omr/reader/missedBarLines.js'
import read from '#msq/omr/evidence/read.js'

export default async function readRevised (
  dets,
  width,
  height,
  models,
  meta,
  { gray = null } = {}
) {
  let rd = await read(dets, width, height, models, meta, { gray })
  const cuts = missedBarLines(rd)
  if (Object.keys(cuts).length) {
    rd = await read(dets, width, height, models, meta, { gray, cuts })
    rd.revised = cuts
  }
  return rd
}
