'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import cleanPage from '#msq/omr/frontEnd/cleanPage.js'
import inkStavesFrom from '#msq/omr/frontEnd/inkStavesFrom.js'
import lineStarts from '#msq/omr/frontEnd/lineStarts.js'
import staffSymbolsScore from '#msq/omr/frontEnd/staffSymbolsScore.js'

export default function inkStaves (gray, syms) {
  let staves = inkStavesFrom(gray, syms)
  const other = inkStavesFrom(cleanPage(gray), syms)
  if (
    other !== null &&
    (staves === null ||
      staffSymbolsScore(other, syms) > 1.02 * staffSymbolsScore(staves, syms))
  ) {
    staves = other
  }
  if (staves !== null) {
    lineStarts(gray, staves)
  }
  return staves
}
