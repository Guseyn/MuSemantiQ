import adjustTextareaValueToKeepScrollingAlignedWhenItsValueEndsWithNewline from '#msq/web-components/editor/adjustTextareaValueToKeepScrollingAlignedWhenItsValueEndsWithNewline.js'
import parsedHighlights from '#msq/web-components/editor/parsedHighlights.js'
import refreshDivUnderneathTextareaWithNewHtml from '#msq/web-components/editor/refreshDivUnderneathTextareaWithNewHtml.js'

const NEW_LINE = '\n'
const COMMAND_IS_NOT_RECOGNIZABLE = 'command is not recognizable'

const extendedLastLineIndexToParse = (inititalLastLineIndexToParse, numberOfCharsInEachLineInTextarea, currentMapValuesOfCharIndexesWithProgressionOfCommandsFromScenarios) => {
  const linesBelowInitialLastLineToParse = numberOfCharsInEachLineInTextarea.slice(inititalLastLineIndexToParse + 1)
  const numberOfCharsBetweenLastCharInInitialLastLineToParseAndLastCharInLastLineInGeneral = linesBelowInitialLastLineToParse.reduce((numberOfCharsInLines, numberOfCharsInCurrentLine) => numberOfCharsInLines + numberOfCharsInCurrentLine, 0)
  let charIndexFromWhichWeCanCaptureProgressionsAfterInitialLastLineIndexToParse = currentMapValuesOfCharIndexesWithProgressionOfCommandsFromScenarios.length - numberOfCharsBetweenLastCharInInitialLastLineToParseAndLastCharInLastLineInGeneral
  let lastLineIndexToParseAsResult = inititalLastLineIndexToParse
  let weDontNeedToExploreFurtherLinesBelow = false
  let previousLineDoesNotContainNotRecognizableCommands = true
  const informationOnWhetherPreviousLinesReachedProgressionOfMoreThanOneCommand = []
  for (let lineIndex = inititalLastLineIndexToParse + 1; lineIndex < numberOfCharsInEachLineInTextarea.length; lineIndex++) {
    if (lastLineIndexToParseAsResult === (numberOfCharsInEachLineInTextarea.length - 1)) {
      return lastLineIndexToParseAsResult
    }
    const currentMapValuesOfCharIndexesWithProgressionOfCommandsFromScenariosInCurrentLine = currentMapValuesOfCharIndexesWithProgressionOfCommandsFromScenarios.slice(
      charIndexFromWhichWeCanCaptureProgressionsAfterInitialLastLineIndexToParse, charIndexFromWhichWeCanCaptureProgressionsAfterInitialLastLineIndexToParse + numberOfCharsInEachLineInTextarea[lineIndex]
    )
    for (let valueIndex = 0; valueIndex < currentMapValuesOfCharIndexesWithProgressionOfCommandsFromScenariosInCurrentLine.length; valueIndex++) {
      if (currentMapValuesOfCharIndexesWithProgressionOfCommandsFromScenariosInCurrentLine[valueIndex].indexOf(COMMAND_IS_NOT_RECOGNIZABLE) !== -1) {
        if (lastLineIndexToParseAsResult === (numberOfCharsInEachLineInTextarea.length - 1)) {
          return lastLineIndexToParseAsResult
        }
        lastLineIndexToParseAsResult += 1
        charIndexFromWhichWeCanCaptureProgressionsAfterInitialLastLineIndexToParse += numberOfCharsInEachLineInTextarea[lineIndex]
        previousLineDoesNotContainNotRecognizableCommands = false
        break
      } else {
        previousLineDoesNotContainNotRecognizableCommands = true
      }
    }
    if (!previousLineDoesNotContainNotRecognizableCommands) {
      continue
    }
    for (let valueIndex = 0; valueIndex < currentMapValuesOfCharIndexesWithProgressionOfCommandsFromScenariosInCurrentLine.length; valueIndex++) {
      if (lastLineIndexToParseAsResult === (numberOfCharsInEachLineInTextarea.length - 1)) {
        return lastLineIndexToParseAsResult
      }
      if (
        (currentMapValuesOfCharIndexesWithProgressionOfCommandsFromScenariosInCurrentLine[valueIndex].length <= 1) &&
        informationOnWhetherPreviousLinesReachedProgressionOfMoreThanOneCommand[lineIndex - 1] &&
        previousLineDoesNotContainNotRecognizableCommands
      ) {
        weDontNeedToExploreFurtherLinesBelow = true
        break
      }
      if (currentMapValuesOfCharIndexesWithProgressionOfCommandsFromScenariosInCurrentLine[valueIndex].length > 1) {
        informationOnWhetherPreviousLinesReachedProgressionOfMoreThanOneCommand[lineIndex] = true
      } else {
        informationOnWhetherPreviousLinesReachedProgressionOfMoreThanOneCommand[lineIndex] = false
      }
    }
    if (weDontNeedToExploreFurtherLinesBelow) {
      break
    }
    if (lastLineIndexToParseAsResult === (numberOfCharsInEachLineInTextarea.length - 1)) {
      return lastLineIndexToParseAsResult
    }
    lastLineIndexToParseAsResult += 1
    charIndexFromWhichWeCanCaptureProgressionsAfterInitialLastLineIndexToParse += numberOfCharsInEachLineInTextarea[lineIndex]
  }
  return lastLineIndexToParseAsResult
}

// The first newline in a node that still has text after it, or null.
const newlineInsideNode = (node) => {
  const texts = document.createTreeWalker(node, NodeFilter.SHOW_TEXT)
  let numberOfCharsLeft = node.textContent.length
  for (let text = node.nodeType === Node.TEXT_NODE ? node : texts.nextNode(); text; text = texts.nextNode()) {
    const charIndex = text.nodeValue.indexOf(NEW_LINE)
    if (charIndex !== -1 && charIndex + 1 < numberOfCharsLeft) {
      return { text, charIndex }
    }
    numberOfCharsLeft -= text.nodeValue.length
  }
  return null
}

/*
  Which nodes of the layer sit on which line: one list per line, always, so a
  line's index in the text is its index here. A node that runs over several
  lines — a command left unfinished takes in the lines below it — is cut after
  each newline, a span into spans of the same kind, so that a line can be
  replaced without touching its neighbours.
*/
const nodesSplittedInLines = (container) => {
  const result = [ [] ]
  for (let node = container.firstChild; node; node = node.nextSibling) {
    const newline = newlineInsideNode(node)
    if (newline) {
      const restOfNode = document.createRange()
      restOfNode.setStart(newline.text, newline.charIndex + 1)
      restOfNode.setEndAfter(node)
      node.after(restOfNode.extractContents())
    }
    result[result.length - 1].push(node)
    if (node.textContent.endsWith(NEW_LINE)) {
      result.push([])
    }
  }
  return result
}

/*
  Writes the lines from firstLineIndex to lastLineIndex anew. The indices are
  those of the text as it is now, totalNumberOfLines long; the layer still holds
  the text from before, and how many lines it has says which ones these replace.
*/
const updateHtmlHighlightsOnCertainLines = (textarea, divUnderneathTextarea, firstLineIndex, lastLineIndex, totalNumberOfLines, parsedLinesWithHighlights) => {
  // Kept on the layer between keystrokes; a walk over all the nodes is the first
  // one's to pay for.
  const linesOfNodes = divUnderneathTextarea.nodesSplitInLines ||
    (divUnderneathTextarea.nodesSplitInLines = nodesSplittedInLines(divUnderneathTextarea.textContainer))
  const lastLineIndexInLayer = lastLineIndex - (totalNumberOfLines - linesOfNodes.length)
  const wrapperTemplateReplacement = document.createElement('template')
  wrapperTemplateReplacement.innerHTML = parsedLinesWithHighlights
  /*
    This is the path typing takes — a line or two rewritten in place rather than
    the whole layer — so switching the colouring off has to be honoured here too,
    or the text would go back to being coloured at the next keystroke. The
    characters are kept exactly; only the spans around them go, since the layer
    sits under the textarea and the two must agree character for character.
  */
  if (divUnderneathTextarea.highlightingIsOff) {
    const plain = wrapperTemplateReplacement.content.textContent
    wrapperTemplateReplacement.content.replaceChildren(document.createTextNode(plain))
  }
  const wrapperTemplateReplacementContentNode = document.importNode(wrapperTemplateReplacement.content, true)
  /*
    Which nodes sit on which line is kept from keystroke to keystroke — walking
    the whole layer to find that out is what this replaces. The lines just
    rewritten are the only ones whose nodes changed, so they alone are put back
    in the lists, lined up before the fragment is emptied into the document.
  */
  const linesOfNewNodes = nodesSplittedInLines(wrapperTemplateReplacementContentNode)
  // Lines from the middle of the text end with a newline, and what comes after it
  // is the next line, which is in the layer already.
  if (lastLineIndex < totalNumberOfLines - 1) {
    linesOfNewNodes.pop()
  }
  const replacedLines = linesOfNodes.splice(
    firstLineIndex,
    lastLineIndexInLayer - firstLineIndex + 1,
    ...linesOfNewNodes
  )
  const firstNodeBelow = linesOfNodes.slice(firstLineIndex + linesOfNewNodes.length).flat()[0]
  replacedLines.flat().forEach((node) => node.remove())
  divUnderneathTextarea.textContainer.insertBefore(
    wrapperTemplateReplacementContentNode,
    firstNodeBelow || null
  )
  divUnderneathTextarea.scrollTop = textarea.scrollTop
}

const applyTheColours = (divUnderneathTextarea, textarea, parseWholeTextInTextarea) => {
  const textareaValue = adjustTextareaValueToKeepScrollingAlignedWhenItsValueEndsWithNewline(
    textarea.value
  )
  if (parseWholeTextInTextarea) {
    const textareaValueSplittedInLines = textareaValue.split(NEW_LINE)
    const totalNumberOfLines = textareaValueSplittedInLines.length
    textarea.numberOfLinesInTextarea = totalNumberOfLines
    const parsedTextareaValue = parsedHighlights(textareaValue, [], textarea.supportedFontNames)
    textarea.mapOfCharIndexesWithProgressionOfCommandsFromScenarios = parsedTextareaValue.charIndexes
    refreshDivUnderneathTextareaWithNewHtml(divUnderneathTextarea, parsedTextareaValue.html)
    return
  }

  const textareaValueSplittedInLines = textareaValue.split(NEW_LINE).map((line, index, lines) => {
    if (lines[index + 1] !== undefined) {
      return `${line}${NEW_LINE}`
    }
    return line
  })
  const totalNumberOfLines = textareaValueSplittedInLines.length
  const numberOfCharsInEachLineInTextarea = textareaValueSplittedInLines.map(line => line.length)
  const selectionStartInTextarea = textarea.selectionStart
  const linesBeforeSelectionStart = textarea.value.substr(0, selectionStartInTextarea).split(NEW_LINE).slice(0, -1)
  const lineIndexWhereCaretIsOn = linesBeforeSelectionStart.length
  // One entry per character of the whole page, as an array — the part a
  // keystroke reparses is spliced into it in place, further down.
  const currentMapValuesOfCharIndexesWithProgressionOfCommandsFromScenarios = textarea.mapOfCharIndexesWithProgressionOfCommandsFromScenarios
  /*
    One line above the caret, always. The change is shown without colours on
    that line too — showTheChangedTextWithoutColours writes what it is given —
    and a line written without colours is only coloured back by being reparsed.
    Starting at the caret instead left the line above it flat for good, which is
    what the text losing its highlight looked like.
  */
  const firstLineIndexToParse = Math.max(0, lineIndexWhereCaretIsOn - 1)
  const firstCharIndexInParsedLines = numberOfCharsInEachLineInTextarea.slice(0, firstLineIndexToParse).reduce((numberOfCharsInLines, numberOfCharsInCurrentLine) => numberOfCharsInLines + numberOfCharsInCurrentLine, 0) - 1
  // A text that ends with a newline has one more line in the layer than in the
  // textarea. A change that makes or breaks that ending goes down to the end.
  const lastLineIndexToParse = totalNumberOfLines === textarea.numberOfLinesInTextarea
    ? extendedLastLineIndexToParse(lineIndexWhereCaretIsOn, numberOfCharsInEachLineInTextarea, currentMapValuesOfCharIndexesWithProgressionOfCommandsFromScenarios)
    : totalNumberOfLines - 1

  let currentMapValuesOfCharIndexesWithProgressionOfCommandsFromScenariosAfterLastCharIndexInParsedLines = []
  if (textareaValueSplittedInLines[lastLineIndexToParse + 1] !== undefined) {
    const linesBelowLastLineToParse = numberOfCharsInEachLineInTextarea.slice(lastLineIndexToParse + 1)
    const numberOfCharsBetweenLastCharInLastLineToParseAndLastCharInLastLineInGeneral = linesBelowLastLineToParse.reduce((numberOfCharsInLines, numberOfCharsInCurrentLine) => numberOfCharsInLines + numberOfCharsInCurrentLine, 0)
    const charIndexFromWhichWeCanCaptureProgressionsAfterLastLineIndexToParse = currentMapValuesOfCharIndexesWithProgressionOfCommandsFromScenarios.length - numberOfCharsBetweenLastCharInLastLineToParseAndLastCharInLastLineInGeneral
    currentMapValuesOfCharIndexesWithProgressionOfCommandsFromScenariosAfterLastCharIndexInParsedLines = currentMapValuesOfCharIndexesWithProgressionOfCommandsFromScenarios.slice(charIndexFromWhichWeCanCaptureProgressionsAfterLastLineIndexToParse)
  }
  const linesToParse = textareaValueSplittedInLines.slice(firstLineIndexToParse, lastLineIndexToParse + 1)
  const joinedLinesToParse = linesToParse.join('')
  const progressionRightBeforeLinesToParse = (currentMapValuesOfCharIndexesWithProgressionOfCommandsFromScenarios[firstCharIndexInParsedLines] || []).slice()
  const parsedLines = parsedHighlights(
    joinedLinesToParse,
    progressionRightBeforeLinesToParse,
    textarea.supportedFontNames
  )

  /*
    One entry per character of the whole page, and it used to be rebuilt in full
    on every keystroke — read back through Object.values() and written into a new
    object, twice over. The lines just reparsed take the place of the range of
    characters they stand for, in the array that is already there.
  */
  const replacedFrom = firstCharIndexInParsedLines + 1
  const replacedTo = currentMapValuesOfCharIndexesWithProgressionOfCommandsFromScenarios.length -
    currentMapValuesOfCharIndexesWithProgressionOfCommandsFromScenariosAfterLastCharIndexInParsedLines.length
  currentMapValuesOfCharIndexesWithProgressionOfCommandsFromScenarios.splice(
    replacedFrom,
    replacedTo - replacedFrom,
    ...parsedLines.charIndexes
  )
  const parsedLinesWithHighlights = parsedLines.html

  updateHtmlHighlightsOnCertainLines(
    textarea,
    divUnderneathTextarea,
    firstLineIndexToParse,
    lastLineIndexToParse,
    totalNumberOfLines,
    parsedLinesWithHighlights
  )

  textarea.numberOfLinesInTextarea = totalNumberOfLines
}

const escapeForTheLayer = (text) => text
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')

/*
  The text cannot wait for the parse; the colours can.

  What a change touched goes up in the layer in the default colour right away —
  the layer under the textarea has to hold the same characters as the textarea,
  or what you read and what you type drift apart — and the parse colours those
  same lines on the next frame. The keystroke never waits for the parse.
*/
const showTheChangedTextWithoutColours = (divUnderneathTextarea, textarea, parseWholeTextInTextarea) => {
  const textareaValue = adjustTextareaValueToKeepScrollingAlignedWhenItsValueEndsWithNewline(
    textarea.value
  )
  if (parseWholeTextInTextarea) {
    refreshDivUnderneathTextareaWithNewHtml(divUnderneathTextarea, escapeForTheLayer(textareaValue))
    return
  }
  const lines = textareaValue.split(NEW_LINE)
  const caretLine = textarea.value.slice(0, textarea.selectionStart).split(NEW_LINE).length - 1
  const firstLine = Math.max(0, caretLine - 1)
  const lastLine = lines.length === textarea.numberOfLinesInTextarea
    ? caretLine
    : lines.length - 1
  const changedText = lines.slice(firstLine, lastLine + 1).join(NEW_LINE)
  updateHtmlHighlightsOnCertainLines(
    textarea,
    divUnderneathTextarea,
    firstLine,
    lastLine,
    lines.length,
    // the newline that ends the last of these lines goes with it, or the line
    // below is drawn on the same line until the colours come
    escapeForTheLayer(lastLine < lines.length - 1 ? `${changedText}${NEW_LINE}` : changedText)
  )
}

export default (divUnderneathTextarea, textarea, parseWholeTextInTextarea) => {
  showTheChangedTextWithoutColours(divUnderneathTextarea, textarea, parseWholeTextInTextarea)
  /*
    The parse and its colours come on the next frame. A change that lands before
    that frame joins it, and two together are more than one character: the
    incremental parse splices a per-character map that is in step with exactly
    one change, so a burst is coloured by the full parse, which rebuilds that
    map.
  */
  const job = {
    parseWholeTextInTextarea: parseWholeTextInTextarea ||
      Boolean(textarea.theColoursToApplyIsPending),
    // The layer as it stands now, so a rebuild before this frame is seen
    wholeLayerRebuilds: divUnderneathTextarea.wholeLayerRebuilds
  }
  textarea.theColoursToApplyIsPending = job
  requestAnimationFrame(() => {
    if (textarea.theColoursToApplyIsPending !== job) {
      return
    }
    textarea.theColoursToApplyIsPending = null
    /*
      If the layer was rebuilt whole since this job was set going, whoever did it
      is what should stand. It is how the rendered highlights arrive — the first
      paint of an editor, and every re-render — and they are the only ones with
      the ref-ids that navigation between the text and the score matches on.
      Colouring over them here is what left the editor opening with nothing to
      click through. They arrive coloured; nothing is owed here.

      What is owed is what the incremental parse splices into: the per-character
      map and the line count are behind the text once this job is let go, and
      the next keystroke would splice them against what is no longer true. Both
      are brought up to date here — over the text, not over the layer.
    */
    if (divUnderneathTextarea.wholeLayerRebuilds !== job.wholeLayerRebuilds) {
      const textareaValue = adjustTextareaValueToKeepScrollingAlignedWhenItsValueEndsWithNewline(
        textarea.value
      )
      textarea.numberOfLinesInTextarea = textareaValue.split(NEW_LINE).length
      textarea.mapOfCharIndexesWithProgressionOfCommandsFromScenarios = parsedHighlights(
        textareaValue,
        [],
        textarea.supportedFontNames
      ).charIndexes
      return
    }
    applyTheColours(divUnderneathTextarea, textarea, job.parseWholeTextInTextarea)
  })
}
