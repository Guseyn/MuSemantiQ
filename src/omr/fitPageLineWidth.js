'use strict'

/**
 * The custom styles with a page line width the page's music fits in.
 *
 * The page line width recognition writes is the one measured on the picture
 * (see `pageSchema/calculatePageStyles.js`), but MSQ spaces the notes its own
 * way, often wider than the engraver did, and a line that doesn't fit is drawn
 * past the width, with a red dashed line where the width ends. So the page is
 * drawn once with the styles as they are, and when its widest line came out
 * wider than `page line width`, the width is set to that line's, rounded up.
 * A wider width moves nothing on the other lines: their last measure is drawn
 * to the end of the line.
 *
 * `supportedFontSources` is what `setupFonts` gives: drawing needs the fonts.
 * The width is only ever made wider, and only on a page with no page format
 * (a page format sets the width itself). Returns `customStyles` itself when it
 * fits already, or a copy with the width changed.
 */

import generateStyles from '#msq/drawer/generateStyles.js'
import drawPage from '#msq/drawer/elements/the-page/page-lines/drawPage.js'

// how much wider than the width a line has to be to count, in pixels
const EPSILON = 0.001

export default function fitPageLineWidth (pageSchema, customStyles, supportedFontSources) {
  const styles = generateStyles({ ...customStyles, fontSources: supportedFontSources })
  if (styles.pageFormat !== 'none') {
    return customStyles
  }
  const { widestPageLine } = drawPage(pageSchema)(styles, 0, 0)
  if (!(widestPageLine > styles.pageLineMaxWidth + EPSILON)) {
    return customStyles
  }
  return { ...customStyles, pageLineMaxWidth: `${Math.ceil(widestPageLine)}` }
}
