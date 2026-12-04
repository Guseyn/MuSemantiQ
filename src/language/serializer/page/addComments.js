'use strict'

/**
 * Put each comment back on the line it was written on.
 *
 * A comment remembers where it sat in the source, and the parser reads those
 * line numbers back out, so writing the comments anywhere else would change
 * them. Each block is laid into the lines it claims, and the page is padded with
 * blank lines when a comment sits past the end of the music.
 *
 * The parser keeps a comment's text without the blank lines inside it, but
 * remembers the line it ended on. Those blank lines are put back before the
 * closing quote, so that the comment ends where it did and everything after it
 * stays on its own line.
 */
export default function addComments (lines, comments) {
  const placed = [ ...lines ]
  for (const comment of comments || []) {
    const quote = comment.startQuote || '"'
    const block = `comment: ${quote}${comment.text}${quote}`.split('\n')
    const from = (comment.startLineNumber || 1) - 1
    const linesItTook = (comment.endLineNumber || 0) - from
    while (block.length > 1 && block.length < linesItTook) {
      block.splice(block.length - 1, 0, '')
    }
    while (placed.length < from) {
      placed.push('')
    }
    placed.splice(from, 0, ...block)
  }
  return placed
}
