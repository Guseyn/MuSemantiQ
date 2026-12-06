'use strict'

/**
 * How sure the evidence model is of one note: that it is there, and of its
 * pitch, which is its staff position and its alteration together.
 */
export default function createNoteConfidence (upstream) {
  if (!upstream) {
    return null
  }
  const probability = (head) => head && typeof head.p === 'number' ? head.p : 1
  return {
    presence: upstream.real,
    pitch: Math.min(probability(upstream.pos), probability(upstream.alter))
  }
}
