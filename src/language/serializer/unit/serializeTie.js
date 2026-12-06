'use strict'

/**
 * One tie: the words that reach for it, then its direction and how far it
 * bends.
 */
export default function serializeTie (words, params) {
  const said = [ words ]
  if (params.direction) {
    said.push(params.direction)
  }
  if (params.roundCoefficientFactor) {
    said.push(`with roundness ${params.roundCoefficientFactor}`)
  }
  return said.join(' ')
}
