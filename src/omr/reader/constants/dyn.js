'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

const DYN = new Set(
  'p pp ppp pppp ppppp mp mf f ff fff ffff fffff fp fz sf sfz sffz sfp sfpp rf rfz pf'.split(
    ' '
  )
)

export default DYN
