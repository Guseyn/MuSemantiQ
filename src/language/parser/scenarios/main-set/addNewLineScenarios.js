'use strict'

import findNextTokenValueOnTheLine from '#msq/language/parser/scenarios/token/findNextTokenValueOnTheLine.js'
import regexps from '#msq/language/parser/scenarios/static-objects/regexps.js'
import getLastMeasureParams from '#msq/language/parser/scenarios/page-schema/getLastMeasureParams.js'

export default function (scenarios) {
  scenarios['new'] = {
    leadingTokens: [ 'new' ],
    considerJoinedTokenAccumulatorWithoutCommandDelimitersAsPartOfTokensAndConjunctionsBetweenThem: true,
    condition: (unitext, lineNumber, currentToken, tokenValues, joinedTokenValuesWithRealDelimiters, progressionOfCommandsFromScenarios, parserState) => {
      return currentToken.firstOnTheLine &&
        regexps.new.test(tokenValues) &&
        regexps.line.test([
          findNextTokenValueOnTheLine(
            unitext, currentToken.firstCharIndexOfNextToken
          )
        ])
    },
    itIsNewCommandProgressionFromLevel: 0,
    activateActionWhenProgressionOfCommandsChangesIfItIsLastTokenAndActionDidntHappenBefore: true
  }
  scenarios['new line'] = {
    requiredCommandProgression: 'new',
    onTheSameLineAsPrevScenario: true,
    considerJoinedTokenAccumulatorWithoutCommandDelimitersAsPartOfTokensAndConjunctionsBetweenThem: true,
    condition: (unitext, lineNumber, currentToken, tokenValues, joinedTokenValuesWithRealDelimiters, progressionOfCommandsFromScenarios, parserState) => {
      return currentToken.lastOnTheLine &&
        regexps.line.test(tokenValues)
    },
    action: (unitext, lineNumber, currentToken, tokenValues, joinedTokenValuesWithRealDelimiters, progressionOfCommandsFromScenarios, parserState) => {
      parserState.pageSchema.measuresParams = parserState.pageSchema.measuresParams || []
      parserState.numberOfPageLines += 1
      const lastMeasureParamsValue = getLastMeasureParams(parserState.pageSchema)
      if (lastMeasureParamsValue) {
        lastMeasureParamsValue.isLastMeasureOnPageLine = true
      }
      parserState.pageSchema.measuresParams.push({
        closingBarLineName: 'barLine',
        pageLineNumber: parserState.numberOfPageLines
      })
      parserState.newlineAlreadyIntroducedNewMeasure = true
      // what the line's first measure gets from the lines above, which a
      // command of that measure may still change (see
      // initNewMeasureParamsIfThereIsAlreadySuchMeasurePropertyOrNoMeasuresAtAll)
      parserState.settingsCopiedByNewLine = []
      const updatedLastMeasureParamsValue = getLastMeasureParams(parserState.pageSchema)
      if (parserState.lastCrossStaveConnectionsParamsForEachLine) {
        updatedLastMeasureParamsValue.connectionsParams = JSON.parse(JSON.stringify(parserState.lastCrossStaveConnectionsParamsForEachLine))
        parserState.settingsCopiedByNewLine.push('connectionsParams')
      }
      if (parserState.lastInstrumentTitlesParamsForEachLine) {
        updatedLastMeasureParamsValue.instrumentTitlesParams = JSON.parse(JSON.stringify(parserState.lastInstrumentTitlesParamsForEachLine))
        parserState.settingsCopiedByNewLine.push('instrumentTitlesParams')
      }
      if (parserState.lastKeySignatureName) {
        updatedLastMeasureParamsValue.keySignatureName = parserState.lastKeySignatureName
        updatedLastMeasureParamsValue.keySignatureNameForEachLineId = parserState.lastKeySignatureNameForEachLineId
        parserState.settingsCopiedByNewLine.push('keySignatureName')
      }
      if (parserState.lastTimeSignatureParams) {
        updatedLastMeasureParamsValue.timeSignatureParams = parserState.lastTimeSignatureParams
        parserState.settingsCopiedByNewLine.push('timeSignatureParams')
      }
      parserState.lastBeamStatus = {}
    },
    itIsNewCommandProgressionFromLevel: 1
  }
}
