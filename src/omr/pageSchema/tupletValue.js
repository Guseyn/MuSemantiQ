'use strict'

/**
 * How MSQ writes a tuplet ratio: the first number alone when the second is the
 * one MSQ assumes for it (`3` is `3:2`), the whole ratio otherwise.
 */
const DEFAULT_NORMALS = { 2: 3, 3: 2, 5: 4, 6: 4, 7: 4, 9: 8, 12: 8 }

export default function tupletValue ({ actual, normal }) {
  const assumed = DEFAULT_NORMALS[actual] === undefined ? actual - 1 : DEFAULT_NORMALS[actual]
  return normal === assumed ? `${actual}` : `${actual}:${normal}`
}
