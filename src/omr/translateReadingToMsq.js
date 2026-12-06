'use strict'

/**
 * MSQ text from a reading: the reading is mapped to a page schema
 * (`buildPageSchemaFromReading`), checked, and serialized.
 *
 * What the reader of the text should check (uncertain units and repairs) is
 * written into the page as one comment at its top, a line for each place,
 * unless `options.confidenceCommentThreshold` is 0 and nothing was repaired.
 *
 * The sizes of the page (its line width, the space between staves and between
 * lines, the font sizes of the headings) are written as styles at its top,
 * measured on the picture (`calculatePageStyles`), unless `options.pageStyles`
 * is false.
 *
 * The page is white (`background color is white`), as paper is, rather than
 * MSQ's own cream: `options.backgroundColor` sets another colour, or null
 * leaves it out.
 *
 * With `options.fontSources` (what `setupFonts` gives), the page is drawn once,
 * and `page line width` is made as wide as its widest line when MSQ's spacing
 * needs more room than the picture's line had (`fitPageLineWidth`): no line is
 * drawn past the width, with the red dashed line that marks it.
 *
 * Returns `{ msqText, pageSchema, customStyles, comments, diagnostics }`. `diagnostics` holds
 * the repairs, the models the reading came from and whether the page schema
 * is valid; an invalid one is a bug of the mapper, and is reported, not thrown.
 */

import buildPageSchemaFromReading from '#msq/omr/pageSchema/buildPageSchemaFromReading.js'
import calculatePageStyles from '#msq/omr/pageSchema/calculatePageStyles.js'
import serialize from '#msq/language/serializer/serialize.js'
import validatePageSchema from '#msq/language/schema/validatePageSchema.js'
import fitPageLineWidth from '#msq/omr/fitPageLineWidth.js'

export default function translateReadingToMsq (reading, options = {}) {
  const { pageSchema, comments: lines, repairs } = buildPageSchemaFromReading(reading, options)
  const validation = validatePageSchema(pageSchema)
  const comments = lines.length === 0
    ? []
    : [ {
        text: `\nomr: check these places\n${lines.join('\n')}\n`,
        startQuote: '"',
        startLineNumber: 1,
        endLineNumber: lines.length + 3
      } ]
  // white, as paper is, rather than MSQ's own cream, unless asked otherwise
  const backgroundColor = options.backgroundColor === undefined ? 'white' : options.backgroundColor
  const measuredStyles = {
    ...(backgroundColor ? { backgroundColor } : {}),
    ...(options.pageStyles === false ? {} : calculatePageStyles(reading))
  }
  const customStyles = options.fontSources && validation.valid
    ? fitPageLineWidth(pageSchema, measuredStyles, options.fontSources)
    : measuredStyles
  const msqText = serialize(pageSchema, customStyles, {}, comments)
  return {
    msqText,
    pageSchema,
    customStyles,
    comments,
    diagnostics: {
      valid: validation.valid,
      errors: validation.valid ? [] : validation.errors,
      repairs,
      models: reading.models,
      source: reading.source
    }
  }
}
