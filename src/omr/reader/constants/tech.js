'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

const TECH = {
  artic_upbow: 'up-bow',
  artic_dnbow: 'down-bow',
  artic_harm: 'harmonic',
  artic_open: 'open-string',
  artic_stop: 'stopped',
  artic_snap: 'snap-pizzicato',
}

export default TECH
