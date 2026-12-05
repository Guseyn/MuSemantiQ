'use strict'

/**
 * The UTF-8 text of a length-delimited field.
 */

const decoder = new TextDecoder()

export default function readText (bytes, field) {
  return decoder.decode(bytes.subarray(field.from, field.to))
}
