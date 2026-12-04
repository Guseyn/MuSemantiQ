'use strict'

/**
 * The spans of each kind, in the order their commands are written, and what an
 * end of each may say about where it is.
 *
 * `field` is where the units keep the mark; `endpointCoordinates` is what an
 * endpoint may name beyond its unit number; `goesThrough` marks the kind whose
 * command can list units it passes through, and whose ends have sides.
 *
 * Similes come first: a simile of beats adds the units it stands for to its
 * voice, and the other spans count units as they are once those are in place.
 */
const SPAN_KINDS = [
  { field: 'simileMark', endpointCoordinates: {} },
  { field: 'tupletMarks', endpointCoordinates: { measure: true } },
  { field: 'slurMarks', endpointCoordinates: { measure: true, stave: true }, goesThrough: true },
  { field: 'glissandoMarks', endpointCoordinates: { measure: true, stave: true } },
  { field: 'octaveSignMark', endpointCoordinates: { measure: true } },
  { field: 'dynamicChangeMark', endpointCoordinates: { measure: true } }
]

export default SPAN_KINDS
