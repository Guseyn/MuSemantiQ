'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

const ACCID_ALTER = {
  sharp: 1,
  flat: -1,
  natural: 0,
  dsharp: 2,
  dflat: -2,
  natsharp: 1,
  natflat: -1,
}

export default ACCID_ALTER
