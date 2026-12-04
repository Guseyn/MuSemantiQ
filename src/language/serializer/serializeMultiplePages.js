'use strict'

/**
 * Several parsed pages, written back as one MSQ document.
 *
 * The reverse of parsing a document page by page: each page is serialized on
 * its own, exactly as `serialize` writes a single page, and the pages are
 * joined at the page delimiter. Splitting the result at that delimiter and
 * parsing every part gives back the pages it came from.
 *
 * The arguments are the page-aligned arrays the multi-page parser returns, so
 * its result can be handed back here as it is.
 *
 * In a document, each page after the first begins on the line of the delimiter
 * before it: splitting at the delimiter leaves the rest of that line, empty, as
 * the page's first line, and the page's own text starts on its second. The
 * comments of such a page remember their lines counted that way, so the page is
 * written the same way and joined right after the delimiter.
 */

import serialize from '#msq/language/serializer/serialize.js'
import PAGE_DELIMITER from '#msq/language/pageDelimiter.js'

/**
 * @param {Array<Object>} pageSchemaForEachPage
 * @param {Array<Object>} [customStylesForEachPage]
 * @param {Array<Object>} [midiSettingsForEachPage]
 * @param {Array<Array>}  [commentsForEachPage]
 * @returns {string} MSQ source of every page, separated by the page delimiter
 */
export default function serializeMultiplePages (
  pageSchemaForEachPage,
  customStylesForEachPage,
  midiSettingsForEachPage,
  commentsForEachPage
) {
  return (pageSchemaForEachPage || [])
    .map((pageSchema, pageIndex) => serialize(
      pageSchema,
      (customStylesForEachPage || [])[pageIndex],
      (midiSettingsForEachPage || [])[pageIndex],
      (commentsForEachPage || [])[pageIndex],
      { followsPageDelimiter: pageIndex > 0 }
    ))
    .join(PAGE_DELIMITER)
}
