'use strict'

/**
 * Whether a glissando has to be written as its own command: it reaches a second
 * unit, or it was given a form, which only that command can state. One that
 * touches a single unit with neither is the same thing as `with glissando` on
 * that unit, and is written there.
 */
export default function isSpanGlissando (span) {
  return span.occurrences > 1 || Boolean(span.params.form || span.endParams.form)
}
