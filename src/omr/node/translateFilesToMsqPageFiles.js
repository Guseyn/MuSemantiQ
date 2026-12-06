'use strict'

/**
 * Node only: picture files of pages of printed music, read in their order,
 * written as one MSQ file a page.
 *
 *   - `inputPaths`: the pictures, PNG or JPEG, one page each, in page order
 *     (a PDF's pages too, drawn as images first: PDF is not read in Node.js);
 *   - `outputDir`: where to write; made when it is not there;
 *   - `baseName`: the files are `<baseName>-page-<NN>.msq`, `NN` from 01,
 *     with as many digits as the last page needs, so they sort in order;
 *   - `options`: those of `translateImagesToMsqPages` (`omrModels` is
 *     required), plus:
 *       - `writeDiagnostics`: also `<baseName>-page-<NN>.omr.json` beside each
 *         page: its reading, the confidence of everything read, the repairs;
 *       - `writeAllPages`: also `<baseName>.msq`, all the pages in one text.
 *
 * A file of a run before is written over only when this run writes the same
 * name; nothing else in `outputDir` is touched.
 *
 * Returns `{ pageFiles, allPagesPath }`: `pageFiles` a `{ pageNumber, msqPath,
 * diagnosticsPath }` for each page (`diagnosticsPath` null unless written), and
 * `allPagesPath` null unless written.
 */

import fsp from 'node:fs/promises'
import path from 'node:path'

import translateImagesToMsqPages from '#msq/omr/translateImagesToMsqPages.js'

export default async function translateFilesToMsqPageFiles ({ inputPaths, outputDir, baseName, options = {} }) {
  if (!Array.isArray(inputPaths) || inputPaths.length === 0) {
    throw new Error('translateFilesToMsqPageFiles needs inputPaths, the picture files, in page order')
  }
  if (!outputDir || !baseName) {
    throw new Error('translateFilesToMsqPageFiles needs outputDir and baseName')
  }
  const pictures = await Promise.all(inputPaths.map(async (inputPath) => new Uint8Array(await fsp.readFile(inputPath))))
  const { msqText, pages } = await translateImagesToMsqPages(pictures, {
    ...options,
    names: inputPaths.map((inputPath) => path.basename(inputPath))
  })
  await fsp.mkdir(outputDir, { recursive: true })
  const digits = Math.max(2, String(pages.length).length)
  const pageFiles = []
  for (const [ index, page ] of pages.entries()) {
    const pageNumber = index + 1
    const stem = path.join(outputDir, `${baseName}-page-${String(pageNumber).padStart(digits, '0')}`)
    await fsp.writeFile(`${stem}.msq`, page.msqText)
    let diagnosticsPath = null
    if (options.writeDiagnostics) {
      diagnosticsPath = `${stem}.omr.json`
      await fsp.writeFile(diagnosticsPath, `${JSON.stringify({ diagnostics: page.diagnostics, reading: page.reading }, null, 2)}\n`)
    }
    pageFiles.push({ pageNumber, msqPath: `${stem}.msq`, diagnosticsPath })
  }
  let allPagesPath = null
  if (options.writeAllPages) {
    allPagesPath = path.join(outputDir, `${baseName}.msq`)
    await fsp.writeFile(allPagesPath, msqText)
  }
  return { pageFiles, allPagesPath }
}
