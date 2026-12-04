'use strict'

/**
 * A parsed page, written back as MSQ source.
 *
 * The reverse of the parser: where `parseLanguage` turns text into a page
 * schema and the settings that came with it, this turns them back into text that
 * parses to the same thing.
 *
 * It is a printer, not a transcript. The schema records what was meant, not how
 * it was typed, so the output is normalised — one accepted spelling of each
 * command, stem directions always stated, one unit per line. Parsing the result
 * gives back what it came from; it will rarely give back the original
 * characters, and is not meant to.
 *
 * The page is written in this order: the settings that live beside the schema,
 * the page-wide ones that live in it, then measure by measure with a `new line`
 * between page lines, then every span and volta of the page (they name their
 * units, and a span can leave its measure), and last the comments, put back on
 * the lines they came from. Each part lives in its own folder:
 *
 *   page/      settings, page-wide commands, voltas, comments
 *   measure/   a measure's own commands, its staves and voices
 *   unit/      one unit, with everything that hangs off it
 *   spans/     marks that run across units, as their own commands
 *   common/    what more than one of them needs
 *
 * A page schema the parser did not build — an importer's, a recognizer's — can
 * hold what the parser never makes. What is written for it:
 *
 *   - No stem direction: no stem is written, and the parser picks one.
 *   - No `pageLineNumber` or `isLastMeasureOnPageLine`: the page is one line.
 *   - An empty voice before others: opened with `voice`, so it stays empty.
 *   - A measure shorter or longer than its time signature: written as it is;
 *     the language does not check measure lengths.
 *   - Span keys numbered with gaps or out of order: the spans are written in
 *     the order of their keys and come back numbered from one.
 *   - A span without a unit marked `finish`: it finishes on its last unit.
 *   - A span that crosses a page line: cut into one span per line.
 *   - A rest between the named heights: set at the nearest one.
 *   - A duration the language has no word for: not written. Such a schema is
 *     not valid, and `validatePageSchema` says so; check a schema with it
 *     before writing it.
 */

import serializeSettings from '#msq/language/serializer/page/serializeSettings.js'
import STYLE_COMMANDS from '#msq/language/serializer/page/styleCommands.js'
import MIDI_SETTING_COMMANDS from '#msq/language/serializer/page/midiSettingCommands.js'
import serializePageMeta from '#msq/language/serializer/page/serializePageMeta.js'
import serializeVoltas from '#msq/language/serializer/page/serializeVoltas.js'
import addComments from '#msq/language/serializer/page/addComments.js'
import serializeMeasureCommands from '#msq/language/serializer/measure/serializeMeasureCommands.js'
import serializeKeySignature from '#msq/language/serializer/measure/serializeKeySignature.js'
import findKeySignatureInForceAfter from '#msq/language/serializer/measure/findKeySignatureInForceAfter.js'
import serializeStave from '#msq/language/serializer/measure/serializeStave.js'
import serializeSpans from '#msq/language/serializer/spans/serializeSpans.js'
import findSpanGlissandoKeys from '#msq/language/serializer/spans/findSpanGlissandoKeys.js'

/**
 * Write a parsed page as MSQ source.
 *
 * @param {Object} pageSchema     one page, as `generateIntermediateStructuresForSinglePage` returns it
 * @param {Object} [customStyles] the page's styles, as the parser collected them
 * @param {Object} [midiSettings] the page's midi settings, as the parser collected them
 * @param {Array}  [comments]     the page's comments, each with the lines it sat on
 * @param {Object} [options]
 * @param {boolean} [options.followsPageDelimiter] the page comes after a page
 *        delimiter, whose line is the page's first: the page's own text then
 *        starts on its second line, as it does in a document of several pages
 * @returns {string} MSQ source that parses to the same page
 */
export default function serialize (pageSchema, customStyles, midiSettings, comments, options = {}) {
  const schema = pageSchema || {}
  const measures = schema.measuresParams || []
  const lines = [
    ...serializeSettings(customStyles, STYLE_COMMANDS),
    ...serializeSettings(midiSettings, MIDI_SETTING_COMMANDS),
    ...serializePageMeta(schema)
  ]

  const spanGlissandoKeys = findSpanGlissandoKeys(measures)
  const writtenForEachLineIds = new Set()
  let pageLineNumber = null
  // The key in force at the end of the music so far, which a new line starts in.
  let keySignatureInForce
  // Whether that key was declared for each line, so that a new line starts with it.
  let keySignatureIsForEachLine = false
  for (const measure of measures) {
    // A new page line is its own command, not a property of the measure after it.
    const startsNewLine = pageLineNumber !== null && measure.pageLineNumber !== pageLineNumber
    if (startsNewLine) {
      lines.push('', 'new line')
    }
    pageLineNumber = measure.pageLineNumber

    /*
      `new line` already opens the line's first measure, and when a key is
      declared for each line that measure starts with it. A key signature written
      there after another `measure`, or after any other command of the measure,
      finds a key already in it and opens a second measure; so such a new key goes
      straight after `new line`, first, and the measure's other commands after it
      in the forms that can go anywhere in a measure.
    */
    const carriedKeySignatureName = startsNewLine ? keySignatureInForce : undefined
    const keyChangesAtLineStart = startsNewLine && keySignatureIsForEachLine &&
      serializeKeySignature(measure, new Set(writtenForEachLineIds), carriedKeySignatureName).length > 0
    const commands = serializeMeasureCommands(measure, writtenForEachLineIds, carriedKeySignatureName, { keyFirst: keyChangesAtLineStart })
    lines.push(...(keyChangesAtLineStart ? [] : [ '', 'measure' ]), ...commands)
    keySignatureInForce = findKeySignatureInForceAfter(measure, keySignatureInForce)
    if (measure.keySignatureName) {
      keySignatureIsForEachLine = measure.keySignatureNameForEachLineId !== undefined
    }
    for (const stave of measure.stavesParams || []) {
      lines.push(...serializeStave(stave, spanGlissandoKeys))
    }
  }

  lines.push(...serializeSpans(measures))
  lines.push(...serializeVoltas(measures))

  const body = lines.join('\n').trim().split('\n')
  if (options.followsPageDelimiter) {
    body.unshift('')
  }
  return `${addComments(body, comments).join('\n')}\n`
}
