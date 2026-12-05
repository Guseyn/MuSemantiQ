'use strict'

/**
 * MSQ text, of one page or several, with each page's `page line width` made
 * as wide as its widest line (see `fitPageLineWidth.js`).
 *
 * For where recognition ran without fonts, as in a worker of its own: the text
 * it wrote is fitted where the fonts are, in the worker that draws. The text is
 * parsed, and written again only when a width changed, by the serializer,
 * which gives back the same page with the comments where they were. A text
 * that doesn't parse cleanly is given back as it is.
 *
 * `supportedFontSources` is what `setupFonts` gives, and `supportedFontNames`
 * the names of its fonts (`supportedFontNamesFrom`).
 */

import { generateIntermediateStructuresForMultiplePages } from '#msq/language/api.js'
import serializeMultiplePages from '#msq/language/serializer/serializeMultiplePages.js'
import validatePageSchema from '#msq/language/schema/validatePageSchema.js'
import PAGE_DELIMITER from '#msq/language/pageDelimiter.js'
import fitPageLineWidth from '#msq/omr/fitPageLineWidth.js'

export default function fitPageLineWidthsOfText (msqText, supportedFontSources, supportedFontNames) {
  const parsed = generateIntermediateStructuresForMultiplePages({
    multiplePagesText: msqText.split(PAGE_DELIMITER),
    applyHighlighting: false,
    applyOnlyHighlightingWithoutRefIds: false,
    supportedFontNames
  })
  const pageSchemas = parsed.pageSchemaForEachPage
  const isClean = parsed.errorsForEachPage.every((errors) => !errors || errors.length === 0) &&
    pageSchemas.every((pageSchema) => validatePageSchema(pageSchema).valid)
  if (!isClean) {
    return msqText
  }
  const given = parsed.customStylesForEachPage.map((customStyles) => customStyles || {})
  const fitted = given.map((customStyles, index) => fitPageLineWidth(pageSchemas[index], customStyles, supportedFontSources))
  if (fitted.every((customStyles, index) => customStyles === given[index])) {
    return msqText
  }
  return serializeMultiplePages(pageSchemas, fitted, parsed.midiSettingsForEachPage, parsed.commentsForEachPage)
}
