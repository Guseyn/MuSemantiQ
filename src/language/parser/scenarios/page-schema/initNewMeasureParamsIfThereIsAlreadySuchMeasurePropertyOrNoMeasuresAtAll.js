'use strict'

import getLastMeasureParams from '#msq/language/parser/scenarios/page-schema/getLastMeasureParams.js'

export default function (pageSchema, componentName, parserState) {
  pageSchema.measuresParams = pageSchema.measuresParams || []
  if (parserState.numberOfPageLines === 0) {
    parserState.numberOfPageLines += 1
  }
  const componentNameIsNotBarLine = componentName !== 'closingBarLineName'
  if (pageSchema.measuresParams.length === 0) {
    if (componentNameIsNotBarLine) {
      pageSchema.measuresParams.push({
        closingBarLineName: 'barLine',
        pageLineNumber: parserState.numberOfPageLines
      })
    } else if (!parserState.newlineAlreadyIntroducedNewMeasure) {
      pageSchema.measuresParams.push({
        pageLineNumber: parserState.numberOfPageLines
      })
    }
  }
  /*
    A setting the line's first measure got from the lines above (a key or a
    time signature for each line, say) is the line's, not the measure's own: a
    command of that measure changes it rather than opening another measure, also
    after a `measure` command or another setting. Once the music of the measure
    starts, a setting opens a new measure as before.
  */
  const copiedByNewLine = parserState.settingsCopiedByNewLine || []
  const changesCopy = copiedByNewLine.includes(componentName)
  if (changesCopy || componentName === 'stavesParams') {
    parserState.settingsCopiedByNewLine = componentName === 'stavesParams'
      ? []
      : copiedByNewLine.filter((name) => name !== componentName)
  }
  if (componentName) {
    if (
      getLastMeasureParams(pageSchema)[componentName] &&
      !Array.isArray(getLastMeasureParams(pageSchema)[componentName]) &&
      componentNameIsNotBarLine &&
      !parserState.newlineAlreadyIntroducedNewMeasure &&
      !changesCopy
    ) {
      pageSchema.measuresParams.push({
        closingBarLineName: 'barLine',
        pageLineNumber: parserState.numberOfPageLines
      })
      parserState.settingsCopiedByNewLine = []
    }
  }
  parserState.newlineAlreadyIntroducedNewMeasure = false
  parserState.newlineAlreadyIntroducedNewStave = false
  /* const updatedLastMeasureParamsValue = lastMeasureParams(pageSchema)
  if (parserState.lastCrossStaveConnectionsParamsForEachLine) {
    updatedLastMeasureParamsValue.connectionsParams = JSON.parse(JSON.stringify(parserState.lastCrossStaveConnectionsParamsForEachLine))
  }
  if (parserState.lastInstrumentTitlesParamsForEachLine) {
    updatedLastMeasureParamsValue.instrumentTitlesParams = JSON.parse(JSON.stringify(parserState.lastInstrumentTitlesParamsForEachLine))
  }
  if (parserState.lastKeySignatureName) {
    updatedLastMeasureParamsValue.keySignatureName = parserState.lastKeySignatureName
    updatedLastMeasureParamsValue.keySignatureNameForEachLineId = parserState.lastKeySignatureNameForEachLineId
  }
  if (parserState.lastTimeSignatureParams) {
    updatedLastMeasureParamsValue.timeSignatureParams = parserState.lastTimeSignatureParams
  } */
}
