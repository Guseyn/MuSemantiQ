'use strict'

/**
 * The key in force once a measure is over: its own, or the last one a unit in
 * it changed to; `keySignatureBefore` when it changes nothing.
 */
export default function findKeySignatureInForceAfter (measure, keySignatureBefore) {
  let keySignatureName = measure.keySignatureName || keySignatureBefore
  for (const stave of measure.stavesParams || []) {
    for (const units of (stave && stave.voicesParams) || []) {
      for (const unit of units || []) {
        if (unit.keySignatureBefore) {
          keySignatureName = unit.keySignatureBefore
        }
      }
    }
  }
  return keySignatureName
}
