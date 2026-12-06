'use strict'

/**
 * The notes of one page in a reference MIDI, in the shape notesOfPageSchema
 * gives: `{ pitch, measure, onset }`, the measure counted from 0 on the page
 * and the onset in quarter notes from the start of that measure.
 *
 * `reference` is the manifest beside the MIDI (as MusicOCR keeps it): where
 * the piece starts (`startTick`), how long a measure is (`measureQuarters`),
 * which tracks hold it, and which measures each page has. A page is the notes
 * that start within its measures. Measures are counted from `startTick` at a
 * fixed length, so this suits a piece in one meter, as the Rondo is.
 *
 * Tracks are numbered as in the file. Tone.js leaves out the first track of a
 * format 1 file when it holds no notes (the tempo track), so its numbers are
 * lower by the tracks it left out.
 */

import { Midi } from '#msq/midi/lib/@tonejs/Midi.js'
import parseMidi from '#msq/midi/lib/midi-file/midi-parser.js'

export default function notesOfReferenceMidi (midiBytes, reference, pageName) {
  const page = reference.pages.find((candidate) => candidate.name === pageName)
  if (!page) {
    throw new Error(`the reference has no page ${pageName}`)
  }
  const midi = new Midi(midiBytes)
  const quarter = midi.header.ppq
  const [ firstMeasure, lastMeasure ] = page.measures
  const from = reference.startTick + (firstMeasure - 1) * reference.measureQuarters * quarter
  const to = reference.startTick + lastMeasure * reference.measureQuarters * quarter
  const leftOut = parseMidi(midiBytes).tracks.length - midi.tracks.length
  return reference.tracks
    .flatMap((trackNumber) => midi.tracks[trackNumber - leftOut].notes)
    .filter((note) => note.ticks >= from && note.ticks < to)
    .map((note) => {
      const onset = (note.ticks - from) / quarter
      const measure = Math.floor(onset / reference.measureQuarters + 1e-9)
      return { pitch: note.midi, measure, onset: onset - measure * reference.measureQuarters }
    })
    .sort((a, b) => a.measure - b.measure || a.onset - b.onset || a.pitch - b.pitch)
}
