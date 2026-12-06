'use strict'

/**
 * Fingering digits read as tuplet numbers. The copista detector has no
 * fingering class, so the digits printed (or pencilled) over notes in
 * teaching editions come out as `tupletNum`, and the evidence model then
 * reads plain runs as tuplets (six 16ths as a sextuplet). An addition of
 * this app, not part of copisteria.
 *
 * The rule rests on how the two are engraved:
 *   * a tuplet number belongs to a group: one per tuplet, centred over the
 *     group (between two notes for an even group, over the middle note for
 *     an odd one);
 *   * a fingering belongs to a note: centred over its own notehead (or
 *     chord), and consecutive notes often each carry one.
 * Hence a digit centred over a notehead is a fingering when
 *   * another digit at its height sits over a neighbouring note (no note
 *     between them): no tuplet is one note wide;
 *   * another digit sits over another note of its beam group: a tuplet
 *     group carries one number;
 *   * its note is the first or last of a beam group of three or more: a
 *     tuplet number is centred on its group.
 * Any other digit (between two notes, over the middle of a group, over an
 * unbeamed note) stays for the model to judge.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's fingerings.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

const NUMBER = 'tupletNum'

export default NUMBER
