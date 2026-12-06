self['__UNILANG_FONT_SOURCES_STORAGE__'] = {}
// Recognition models by reference (omr.setup), and the running jobs that can be cancelled (omr.cancel).
self['__MSQ_OMR_MODELS_STORAGE__'] = {}
const omrJobs = new Map()

import {
  setupFonts,
  supportedFontNamesFrom,
  isPageSchemaValid,
  generateIntermediateStructuresForSinglePage,
  generateStylesForSinglePage,
  generateSvgForSinglePage,
  generateMidiForSinglePage,
  generateIntermediateStructuresForMultiplePages,
  generateStylesForMultiplePages,
  generateMidiForMultiplePages,
  setupOmrModels,
  translateImageToMsq,
  translateImagesToMsqPages
} from '#msq/api.js'

import { convertUint8ToBase64 } from '#msq/utils.js'
import fitPageLineWidthsOfText from '#msq/omr/fitPageLineWidthsOfText.js'

import generateUnicodePoints from '#msq/drawer/generateUnicodePoints.js'

const eventHandlers = {
  'fonts.setup': async (event) => {
    const id = event.data.id
    const fontConfig = event.data.fontConfig
    const fontSourcesReference = event.data.fontSourcesReference

    if (!id) {
      self.postMessage({
        id,
        error: 'No id provided'
      })
      return
    }

    if (!fontConfig) {
      self.postMessage({
        id,
        error: 'No fontConfig provided'
      })
      return
    }

    if (!fontSourcesReference) {
      self.postMessage({
        id,
        error: 'No fontSourcesReference provided'
      })
      return
    }

    try {
      const supportedFontSources = await setupFonts(fontConfig)
      if (self['__UNILANG_FONT_SOURCES_STORAGE__'][fontSourcesReference]) {
        self.postMessage({
          id,
          error: `Font sources are already registered under reference (${fontSourcesReference})`
        })
        return
      }
      self['__UNILANG_FONT_SOURCES_STORAGE__'][fontSourcesReference] = supportedFontSources
      self.postMessage({ id, status: 'ok' })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error)
      self.postMessage({
        id,
        error: errorMessage
      })
    }
  },
  'glyph.trace': async (event) => {
    const id = event.data.id
    if (!id) {
      self.postMessage({
        id,
        error: 'No id provided'
      })
      return
    }
    const fontSourcesReference = event.data.fontSourcesReference
    if (!fontSourcesReference) {
      self.postMessage({
        id,
        error: 'No fontSourcesReference provided'
      })
      return
    }
    if (!self['__UNILANG_FONT_SOURCES_STORAGE__'][fontSourcesReference]) {
      self.postMessage({
        id,
        error: `Font sources cannot be found by reference (${fontSourcesReference})`
      })
      return
    }
    const characters = event.data.characters
    if (!characters) {
      self.postMessage({
        id,
        error: 'No characters provided'
      })
      return
    }
    const supportedFontSources = self['__UNILANG_FONT_SOURCES_STORAGE__'][fontSourcesReference]
    const musicFontName = event.data.musicFontName
    const musicFontSource = supportedFontSources['music'][musicFontName]
    if (!musicFontSource) {
      self.postMessage({
        id,
        error: `Music font (${musicFontName}) is not registered under reference (${fontSourcesReference})`
      })
      return
    }

    try {
      const missingCharacters = [ ...characters ].filter(
        (character) => musicFontSource.charToGlyphIndex(character) === 0
      )
      if (missingCharacters.length) {
        self.postMessage({ status: 'ok', id, missingCharacters, points: [] })
        return
      }

      const points = generateUnicodePoints(
        characters,
        musicFontSource,
        null,
        event.data.musicFontSourceSize,
        event.data.intervalBetweenStaveLines
      )
      self.postMessage({ status: 'ok', id, missingCharacters, points })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error)
      self.postMessage({
        id,
        error: errorMessage
      })
    }
  },
  'svg.generate': async (event) => {
    const id = event.data.id
    if (!self['__UNILANG_FONT_SOURCES_STORAGE__']) {
      self.postMessage({
        id,
        error: 'Fonts are not configured, please declare <template is="msq-font-loader"> first'
      })
      return
    }
    if (!id) {
      self.postMessage({
        id,
        error: 'No id provided'
      })
      return
    }
    const fontSourcesReference = event.data.fontSourcesReference
    if (!fontSourcesReference) {
      self.postMessage({
        id,
        error: 'No fontSourcesReference provided'
      })
      return
    }
    if (!self['__UNILANG_FONT_SOURCES_STORAGE__'][fontSourcesReference]) {
      self.postMessage({
        id,
        error: `Font sources cannot be found by reference (${fontSourcesReference})`
      })
      return
    }
    const supportedFontSources = self['__UNILANG_FONT_SOURCES_STORAGE__'][fontSourcesReference]
    const supportedFontNames = supportedFontNamesFrom(supportedFontSources)
    const inputText = event.data.inputText
    if (!inputText) {
      self.postMessage({
        id,
        error: 'No inputText provided'
      })
      return
    }
    const {
      pageSchema,
      errors,
      customStyles
    } = generateIntermediateStructuresForSinglePage({
      pageText: inputText,
      applyHighlighting: false,
      applyOnlyHighlightingWithoutRefIds: false,
      supportedFontNames
    })
    if (!isPageSchemaValid(pageSchema)) {
      self.postMessage({
        id,
        error: 'Page schema is not valid'
      })
      return
    }
    const pageStyles = generateStylesForSinglePage({
      customStyles,
      supportedFontSources
    })
    const svg = generateSvgForSinglePage({
      pageSchema,
      pageStyles
    })
    const svgDataSrc = `data:image/svg+xml;base64,${convertUint8ToBase64(new TextEncoder().encode(svg))}`
    self.postMessage({
      status: 'ok',
      id,
      svg,
      svgDataSrc,
      errors
    })
  },
  'midi.generate': async (event) => {
    const id = event.data.id
    if (!id) {
      self.postMessage({
        id,
        error: 'No id provided'
      })
      return
    }
    const inputText = event.data.inputText
    if (!inputText) {
      self.postMessage({
        id,
        error: 'No inputText provided'
      })
      return
    }
    const {
      pageSchema,
      errors,
      midiSettings
    } = generateIntermediateStructuresForSinglePage({
      pageText: inputText,
      applyHighlighting: false,
      applyOnlyHighlightingWithoutRefIds: false
    })
    if (!isPageSchemaValid(pageSchema)) {
      self.postMessage({
        id,
        error: 'Page schema is not valid'
      })
      return
    }
    const midi = generateMidiForSinglePage({
      pageSchema,
      midiSettings
    })
    const midiDataSrc = `data:audio/mpeg;base64,${convertUint8ToBase64(midi.data)}`
    self.postMessage({
      status: 'ok',
      id,
      midiDataSrc,
      errors
    })
  },
  'svg.midi.generate': (event) => {
    const id = event.data.id
    if (!self['__UNILANG_FONT_SOURCES_STORAGE__']) {
      self.postMessage({
        id,
        error: 'Fonts are not configured, please declare <template is="msq-font-loader"> first'
      })
      return
    }
    if (!id) {
      self.postMessage({
        id,
        error: 'No id provided'
      })
      return
    }
    const fontSourcesReference = event.data.fontSourcesReference
    if (!fontSourcesReference) {
      self.postMessage({
        id,
        error: 'No fontSourcesReference provided'
      })
      return
    }
    if (!self['__UNILANG_FONT_SOURCES_STORAGE__'][fontSourcesReference]) {
      self.postMessage({
        id,
        error: `Font sources cannot be found by reference (${fontSourcesReference})`
      })
      return
    }
    const supportedFontSources = self['__UNILANG_FONT_SOURCES_STORAGE__'][fontSourcesReference]
    const supportedFontNames = supportedFontNamesFrom(supportedFontSources)
    const inputText = event.data.inputText
    if (!inputText) {
      self.postMessage({
        id,
        error: 'No inputText provided'
      })
      return
    }
    const {
      pageSchema,
      errors,
      customStyles,
      midiSettings
    } = generateIntermediateStructuresForSinglePage({
      pageText: inputText,
      applyHighlighting: true,
      applyOnlyHighlightingWithoutRefIds: false,
      supportedFontNames
    })
    if (!isPageSchemaValid(pageSchema)) {
      self.postMessage({
        id,
        error: 'Page schema is not valid'
      })
      return
    }
    const pageStyles = generateStylesForSinglePage({
      customStyles,
      supportedFontSources
    })
    const svg = generateSvgForSinglePage({
      pageSchema,
      pageStyles
    })
    const svgDataSrc = `data:image/svg+xml;base64,${convertUint8ToBase64(new TextEncoder().encode(svg))}`

    // TODO: this should be already in page schema somehow already
    if (pageSchema && pageSchema.measuresParams) {
      pageSchema.measuresParams.forEach((measureParams, measureIndex) => {
        measureParams.pageIndex = 0
        measureParams.measureIndexOnPage = measureIndex
      })
    }
    const midi = generateMidiForSinglePage({
      pageSchema,
      midiSettings
    })
    const midiDataSrc = `data:audio/mpeg;base64,${convertUint8ToBase64(midi.data)}`
    const timeStampsMappedWithRefsOn = midi.timeStampsMappedWithRefsOn
    const refsOnMappedWithTimeStamps = midi.refsOnMappedWithTimeStamps
    self.postMessage({
      status: 'ok',
      id,
      svg,
      svgDataSrc,
      midiDataSrc,
      timeStampsMappedWithRefsOn,
      refsOnMappedWithTimeStamps,
      customStyles,
      errors
    })
  },
  'svg.midi.text.generate': (event) => {
    const id = event.data.id
    if (!self['__UNILANG_FONT_SOURCES_STORAGE__']) {
      self.postMessage({
        id,
        error: 'Fonts are not configured, please declare <template is="msq-font-loader"> first'
      })
      return
    }
    if (!id) {
      self.postMessage({
        id,
        error: 'No id provided'
      })
      return
    }
    const fontSourcesReference = event.data.fontSourcesReference
    if (!fontSourcesReference) {
      self.postMessage({
        id,
        error: 'No fontSourcesReference provided'
      })
      return
    }
    if (!self['__UNILANG_FONT_SOURCES_STORAGE__'][fontSourcesReference]) {
      self.postMessage({
        id,
        error: `Font sources cannot be found by reference (${fontSourcesReference})`
      })
      return
    }
    const supportedFontSources = self['__UNILANG_FONT_SOURCES_STORAGE__'][fontSourcesReference]
    const supportedFontNames = supportedFontNamesFrom(supportedFontSources)
    const inputText = event.data.inputText
    if (!inputText) {
      self.postMessage({
        id,
        error: 'No inputText provided'
      })
      return
    }
    const {
      pageSchema,
      errors,
      customStyles,
      midiSettings,
      highlightsHtmlBuffer
    } = generateIntermediateStructuresForSinglePage({
      pageText: inputText,
      applyHighlighting: true,
      applyOnlyHighlightingWithoutRefIds: false,
      supportedFontNames
    })
    if (!isPageSchemaValid(pageSchema)) {
      self.postMessage({
        id,
        error: 'Page schema is not valid'
      })
      return
    }
    const pageStyles = generateStylesForSinglePage({
      customStyles,
      supportedFontSources
    })
    const svg = generateSvgForSinglePage({
      pageSchema,
      pageStyles
    })
    const svgDataSrc = `data:image/svg+xml;base64,${convertUint8ToBase64(new TextEncoder().encode(svg))}`

    // TODO: this should be already in page schema somehow already
    if (pageSchema && pageSchema.measuresParams) {
      pageSchema.measuresParams.forEach((measureParams, measureIndex) => {
        measureParams.pageIndex = 0
        measureParams.measureIndexOnPage = measureIndex
      })
    }
    const midi = generateMidiForSinglePage({
      pageSchema,
      midiSettings
    })
    const midiDataSrc = `data:audio/mpeg;base64,${convertUint8ToBase64(midi.data)}`
    const timeStampsMappedWithRefsOn = midi.timeStampsMappedWithRefsOn
    const refsOnMappedWithTimeStamps = midi.refsOnMappedWithTimeStamps
    self.postMessage({
      status: 'ok',
      id,
      svg,
      svgDataSrc,
      midiDataSrc,
      timeStampsMappedWithRefsOn,
      refsOnMappedWithTimeStamps,
      customStyles,
      highlightsHtmlBuffer,
      errors
    })
  },
  /*
    Every page of a document at once, for an editor with pages. Each page gets
    its own score and its own MIDI, so the player under a page highlights that
    page's notes, and the document gets one MIDI with all pages, played without
    a break between them.
  */
  'pages.svg.midi.text.generate': (event) => {
    const id = event.data.id
    if (!id) {
      self.postMessage({
        id,
        error: 'No id provided'
      })
      return
    }
    const fontSourcesReference = event.data.fontSourcesReference
    if (!fontSourcesReference) {
      self.postMessage({
        id,
        error: 'No fontSourcesReference provided'
      })
      return
    }
    if (!self['__UNILANG_FONT_SOURCES_STORAGE__'][fontSourcesReference]) {
      self.postMessage({
        id,
        error: `Font sources cannot be found by reference (${fontSourcesReference})`
      })
      return
    }
    const supportedFontSources = self['__UNILANG_FONT_SOURCES_STORAGE__'][fontSourcesReference]
    const supportedFontNames = supportedFontNamesFrom(supportedFontSources)
    const pagesText = event.data.pagesText
    if (!Array.isArray(pagesText) || pagesText.length === 0) {
      self.postMessage({
        id,
        error: 'No pagesText provided'
      })
      return
    }
    // Parallel to pagesText: true where the page's score is already up to date
    // with its text, so its SVG and per-page MIDI can be skipped. Defaults to
    // all false so callers that don't send it still get every page generated.
    const isRenderedForEachPage = Array.isArray(event.data.isRenderedForEachPage)
      ? event.data.isRenderedForEachPage
      : pagesText.map(() => false)
    const {
      pageSchemaForEachPage,
      htmlHighlightsForEachPage,
      errorsForEachPage,
      customStylesForEachPage,
      midiSettingsForEachPage
    } = generateIntermediateStructuresForMultiplePages({
      multiplePagesText: pagesText,
      applyHighlighting: true,
      applyOnlyHighlightingWithoutRefIds: false,
      supportedFontNames
    })
    const invalidPageIndex = pageSchemaForEachPage.findIndex(pageSchema => !isPageSchemaValid(pageSchema))
    if (invalidPageIndex !== -1) {
      self.postMessage({
        id,
        error: `Page schema of page ${invalidPageIndex + 1} is not valid`
      })
      return
    }
    const pageStylesForEachPage = generateStylesForMultiplePages({
      customStylesForEachPage,
      supportedFontSources
    })
    // The page schemas above are needed for the combined MIDI regardless. But a
    // page that is already rendered keeps its existing score, so only generate
    // the SVG and per-page MIDI for pages that actually changed.
    const pages = pageSchemaForEachPage.map((pageSchema, pageIndex) => {
      if (isRenderedForEachPage[pageIndex]) {
        return null
      }
      const svg = generateSvgForSinglePage({
        pageSchema,
        pageStyles: pageStylesForEachPage[pageIndex]
      })
      const midi = generateMidiForSinglePage({
        pageSchema,
        midiSettings: midiSettingsForEachPage[pageIndex]
      })
      return {
        svg,
        svgDataSrc: `data:image/svg+xml;base64,${convertUint8ToBase64(new TextEncoder().encode(svg))}`,
        midiDataSrc: `data:audio/mpeg;base64,${convertUint8ToBase64(midi.data)}`,
        timeStampsMappedWithRefsOn: midi.timeStampsMappedWithRefsOn,
        refsOnMappedWithTimeStamps: midi.refsOnMappedWithTimeStamps,
        customStyles: customStylesForEachPage[pageIndex],
        highlightsHtmlBuffer: htmlHighlightsForEachPage[pageIndex],
        errors: errorsForEachPage[pageIndex]
      }
    })
    const midiForAllPages = generateMidiForMultiplePages({
      pageSchemaForEachPage,
      midiSettingsForEachPage
    })
    self.postMessage({
      status: 'ok',
      id,
      pages,
      midiDataSrcForAllPages: `data:audio/mpeg;base64,${convertUint8ToBase64(midiForAllPages.data)}`,
      timeStampsMappedWithRefsOn: midiForAllPages.timeStampsMappedWithRefsOn,
      refsOnMappedWithTimeStamps: midiForAllPages.refsOnMappedWithTimeStamps
    })
  }
}

/*
  Sheet music recognition. A job (omr.translate, omr.translate.pages) answers
  with { id, status: 'progress', stage, ratio } as it goes, then once with
  { id, status: 'ok', … }, { id, status: 'cancelled' } or { id, error }.
  Recognition takes seconds a page, so run it in a worker of its own, not the
  one that draws.
*/
function omrModelsFor (event) {
  const { id, omrModelsReference } = event.data
  const omrModels = self['__MSQ_OMR_MODELS_STORAGE__'][omrModelsReference]
  if (!omrModels) {
    self.postMessage({ id, error: `OMR models cannot be found by reference (${omrModelsReference}): send omr.setup first` })
    return null
  }
  return omrModels
}

async function runOmrJob (event, translate) {
  const { id } = event.data
  if (!id) {
    self.postMessage({ id, error: 'No id provided' })
    return
  }
  const omrModels = omrModelsFor(event)
  if (!omrModels) {
    return
  }
  const controller = new AbortController()
  omrJobs.set(id, controller)
  const options = event.data.options || {}
  try {
    const result = await translate({
      preprocess: options.preprocess,
      confidenceCommentThreshold: options.confidenceCommentThreshold,
      omrModels,
      signal: controller.signal,
      onProgress: (progress) => self.postMessage({ id, status: 'progress', ...progress })
    })
    self.postMessage({ id, status: 'ok', ...result })
  } catch (error) {
    if (controller.signal.aborted) {
      self.postMessage({ id, status: 'cancelled' })
    } else {
      self.postMessage({ id, error: error instanceof Error ? error.message : String(error) })
    }
  } finally {
    omrJobs.delete(id)
  }
}

/* What a page's result sends back: its text and diagnostics, and its reading when asked for. */
function omrPageResult ({ msqText, diagnostics, reading }, withReading) {
  return withReading ? { msqText, diagnostics, reading } : { msqText, diagnostics }
}

Object.assign(eventHandlers, {
  'omr.setup': async (event) => {
    const { id, modelConfig, omrModelsReference } = event.data
    if (!id || !omrModelsReference) {
      self.postMessage({ id, error: 'omr.setup needs an id and an omrModelsReference' })
      return
    }
    try {
      if (!self['__MSQ_OMR_MODELS_STORAGE__'][omrModelsReference]) {
        self['__MSQ_OMR_MODELS_STORAGE__'][omrModelsReference] = await setupOmrModels(modelConfig || {})
      }
      self.postMessage({ id, status: 'ok' })
    } catch (error) {
      self.postMessage({ id, error: error instanceof Error ? error.message : String(error) })
    }
  },
  'omr.translate': (event) => runOmrJob(event, async (options) => {
    const { picture, options: { name = null, withReading = false } = {} } = event.data
    if (!picture) {
      throw new Error('No picture provided')
    }
    return omrPageResult(await translateImageToMsq(picture, { ...options, name }), withReading)
  }),
  'omr.translate.pages': (event) => runOmrJob(event, async (options) => {
    const { pictures, options: { names = [], dpi, withReading = false } = {} } = event.data
    if (!Array.isArray(pictures) || pictures.length === 0) {
      throw new Error('No pictures provided')
    }
    const { msqText, pages } = await translateImagesToMsqPages(pictures, { ...options, names, ...(dpi ? { dpi } : {}) })
    return { msqText, pages: pages.map((page) => omrPageResult(page, withReading)) }
  }),
  /*
    The text recognition wrote, with each page's line width made as wide as
    the widest line MSQ draws of it: { id, inputText, fontSourcesReference }
    answers { id, status: 'ok', msqText }. It draws, so it goes to the worker
    with the fonts, the one that draws, not the one that recognizes.
  */
  'omr.fit': (event) => {
    const { id, inputText, fontSourcesReference } = event.data
    const fontSources = (self['__UNILANG_FONT_SOURCES_STORAGE__'] || {})[fontSourcesReference]
    if (!id || typeof inputText !== 'string' || !fontSources) {
      self.postMessage({ id, error: 'omr.fit needs an id, an inputText and the fontSourcesReference of fonts set up in this worker' })
      return
    }
    try {
      const msqText = fitPageLineWidthsOfText(inputText, fontSources, supportedFontNamesFrom(fontSources))
      self.postMessage({ id, status: 'ok', msqText })
    } catch (error) {
      self.postMessage({ id, error: error instanceof Error ? error.message : String(error) })
    }
  },
  'omr.cancel': (event) => {
    const { id, jobId } = event.data
    const controller = omrJobs.get(jobId)
    if (controller) {
      controller.abort(new Error('Cancelled'))
    }
    self.postMessage({ id, status: 'ok', cancelled: Boolean(controller) })
  }
})

self.onmessage = async (event) => {
  const name = event.data.name
  if (!name || !eventHandlers[name]) {
    throw new Error('event must have a name and it must be supported')
  }
  await eventHandlers[name](event)
}
