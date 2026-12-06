'use strict'

/**
 * A page's detections, read at the size its staff space asks for
 * (pipeline.detections): a first read at 2048 px checks the ink's staff
 * space and stands in for it where the line finder fails.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's detect.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import chooseStaffSpace from '#msq/omr/detector/chooseStaffSpace.js'
import findStaves from '#msq/omr/frontEnd/findStaves.js'
import imgszFor from '#msq/omr/detector/imgszFor.js'
import measureSpace from '#msq/omr/detector/measureSpace.js'
import prepare from '#msq/omr/detector/prepare.js'
import runDetector from '#msq/omr/detector/runDetector.js'

export default async function detectPage (
  gray,
  width,
  height,
  models,
  meta,
  { onProgress } = {}
) {
  const ink = findStaves(gray, width, height).spacing
  onProgress?.({ stage: 'detecting symbols', ratio: 0.1 })
  const first = await runDetector(
    prepare(gray, width, height, 2048),
    models,
    meta
  )
  const imgsz = imgszFor(
    chooseStaffSpace(ink, measureSpace(first)),
    Math.max(width, height)
  )
  if (imgsz === 2048) {
    return { dets: first, imgsz, ink }
  }
  onProgress?.({ stage: 'detecting symbols', ratio: 0.5 })
  const dets = await runDetector(
    prepare(gray, width, height, imgsz),
    models,
    meta
  )
  return { dets, imgsz, ink }
}
