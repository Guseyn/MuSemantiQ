'use strict'

/**
 * The line that separates pages in one MSQ document.
 *
 * MSQ itself has no page break: a page is parsed on its own, and a document of
 * several pages is split at this line before parsing and joined at it after
 * serializing. Everything that splits or joins pages takes it from here, so
 * the tests, the CLI and the serializer can never disagree about it.
 */
const PAGE_DELIMITER = '====next page===='

export default PAGE_DELIMITER
