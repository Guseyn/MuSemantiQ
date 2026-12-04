'use strict'

/**
 * MSQ text from a reading: the reading is mapped to a page schema
 * (`buildPageSchemaFromReading`), checked, and serialized.
 *
 * What the reader of the text should check (uncertain units and repairs) is
 * written into the page as one comment at its top, a line for each place,
 * unless `options.confidenceCommentThreshold` is 0 and nothing was repaired.
 *
 * Returns `{ msqText, pageSchema, comments, diagnostics }`. `diagnostics` holds
 * the repairs, the models the reading came from and whether the page schema
 * is valid; an invalid one is a bug of the mapper, and is reported, not thrown.
 */

import buildPageSchemaFromReading from '#msq/omr/pageSchema/buildPageSchemaFromReading.js'
import serialize from '#msq/language/serializer/serialize.js'
import validatePageSchema from '#msq/language/schema/validatePageSchema.js'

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
  const msqText = serialize(pageSchema, {}, {}, comments)
  return {
    msqText,
    pageSchema,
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
