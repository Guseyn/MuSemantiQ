'use strict'

/**
 * ------------------------------------------------------------------ ties, beams, slurs
 * This app's hand edits (see pipeline/edit.js) come as `rd.userSpans`:
 * { claimed (curve symbol indices: no longer read automatically), noTie
 * (note symbol indices: no automatic tie from them), list ([{ ref, kind:
 * "tie" | "slur", from, to (note symbol indices), curve (index or null) }]) }.
 * Without it, the writing is upstream's.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's write.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

const NO_USER_SPANS = { claimed: new Set(), noTie: new Set(), list: [] }

export default NO_USER_SPANS
