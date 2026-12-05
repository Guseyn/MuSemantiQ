import MSQTemplateElement from '#msq/web-components/msq-template.js'
import downloadContent from '#msq/web-components/utils/downloadContent.js'
import copyText from '#msq/web-components/utils/copyText.js'
import attachHighlighterToMidiPlayer from '#msq/web-components/utils/attachHighlighterToMidiPlayer.js'
import overrideMidiPlayerStyles from '#msq/web-components/utils/overrideMidiPlayerStyles.js'
import addUtilsToMidiPlayerControlPanel from '#msq/web-components/utils/addUtilsToMidiPlayerControlPanel.js'
import { fontNames } from '#msq/web-components/utils/fontNames.js'
import loadFontFace from '#msq/web-components/utils/loadFontFace.js'
import initializeEditor from '#msq/web-components/editor/initializeEditor.js'
import refreshDivUnderneathTextareaWithNewHtml from '#msq/web-components/editor/refreshDivUnderneathTextareaWithNewHtml.js'
import parsedHighlights from '#msq/web-components/editor/parsedHighlights.js'
import readMusicFromPicture, { cancelReadingMusic, readingSummary } from '#msq/web-components/utils/readMusicFromPicture.js'
import '#msq/web-components/lib/html-midi-player/player.js'

import utilsPanel from '#msq/web-components/css/utilsPanel.js'
import { svgWithTopRadius } from '#msq/web-components/css/svgSurface.js'
import highlights from '#msq/web-components/css/highlights.js'
import editorCss from '#msq/web-components/css/editor.js'

import previewIcon from '#msq/web-components/icons/previewIcon.js'
import readIcon from '#msq/web-components/icons/readIcon.js'
import downloadIcon from '#msq/web-components/icons/downloadIcon.js'
import copyIcon from '#msq/web-components/icons/copyIcon.js'
import settingsIcon from '#msq/web-components/icons/settingsIcon.js'
import doneIcon from '#msq/web-components/icons/doneIcon.js'
import pictureIcon from '#msq/web-components/icons/pictureIcon.js'

const layout = /*css*/`
  div[data-inner-wrapper] {
    --player-top-radius: 0;
    --player-bottom-radius: var(--border-radius);
    --player-top-border: 1px solid var(--border-color);
  }
  /* midi-player sets its own display, so [hidden] alone would not hide it. */
  [hidden] {
    display: none !important;
  }
`

/**
 * The score and the text are two views of one document, and you see one at a
 * time: readIcon shows the text, previewIcon shows the score and player.
 *
 * previewIcon means something different here than in msq-svg-midi, where it
 * opens the SVG in a new tab.
 *
 * With data-omr-models, the name a msq-omr-models-loader registered its models
 * under, the toolbar has one more button, pictureIcon: it reads a photo or a
 * PDF of printed music into MSQ, which replaces the text, and shows its score.
 * While it reads, a card in the middle says how far along it is, and can stop
 * it; after, a bar at the top says what came of it.
 */
class MuSemantiQEditor extends MSQTemplateElement {
  // Which view the settings were opened from, so closing them goes back to it.
  #wasShowing = 'score'
  // The room the score takes, measured while it is showing.
  #viewSize = null
  // The reading of a picture under way, if there is one.
  #readingJobId = null

  async render() {
    this.fontSourcesReference = this.requiredFontSourcesReference()
    this.msqText = this.inputText
    this.#buildView(await this.#generate(this.msqText))
  }

  #generate(inputText) {
    return this.requestFromWorker({
      name: 'svg.midi.text.generate',
      fontSourcesReference: this.fontSourcesReference,
      inputText
    })
  }

  #buildView(generated) {
    const elm = this.createShadowHost({
      renderedBy: 'msq-editor',
      label: 'Music score editor',
      styles: [ utilsPanel, svgWithTopRadius, highlights, editorCss, layout ],
      html: /*html*/`
        <div data-inner-wrapper>
          <div data-utils role="toolbar" aria-label="Editor actions">
            <button type="button" data-download-svg aria-label="Download the score as SVG">${downloadIcon}</button>
            <button type="button" data-read-msq aria-label="Edit the MuSemantiQ source">${readIcon}</button>
            <button type="button" data-view-preview hidden aria-label="Render the score">${previewIcon}</button>
            <button type="button" data-copy-msq aria-label="Copy the MuSemantiQ source">${copyIcon}</button>
            ${this.hasAttribute('data-omr-models') ? /*html*/`
              <button type="button" data-read-picture aria-label="Read music from a photo or a PDF">${pictureIcon}</button>
            ` : ''}
            <button type="button" data-settings aria-label="Settings">${settingsIcon}</button>
          </div>
          ${this.hasAttribute('data-omr-models') ? /*html*/`
            <input type="file" accept="image/*,application/pdf" data-picture-file hidden>
            <div data-omr-status role="status" hidden>
              <div data-omr-card>
                <span data-omr-message></span>
                <progress max="1"></progress>
                <button type="button" data-omr-stop>Cancel</button>
              </div>
            </div>
          ` : ''}
          <div data-svg-container data-scroll tabindex="0" role="group" aria-label="Score"></div>
          <div data-text-container hidden></div>
          <div data-settings-container hidden role="group" aria-label="Settings">
            <label>
              <input type="checkbox" data-setting="autocomplete" checked>
              <span>Suggest commands as I type</span>
            </label>
            <label>
              <input type="checkbox" data-setting="highlighting" checked>
              <span>Colour the source</span>
            </label>
            <label>
              <input type="number" data-setting="font-size" min="8" max="72" step="1">
              <span>Editor font size (px)</span>
            </label>
            <label>
              <input type="color" data-setting="played-colour">
              <span>Colour of a note as it sounds</span>
            </label>
            <label>
              <input type="color" data-setting="reference-colour">
              <span>Colour of the box that links a word to its glyph</span>
            </label>
            <label>
              <span>Sound Font URL</span>
              <input type="text" data-setting="sound-font" spellcheck="false"
                placeholder="leave empty for the default soundfont">
            </label>
          </div>
        </div>
      `
    })

    this.host = elm
    this.wrapper = elm.shadowRoot.querySelector('div[data-inner-wrapper]')
    this.svgContainer = elm.shadowRoot.querySelector('div[data-svg-container]')
    this.textContainer = elm.shadowRoot.querySelector('div[data-text-container]')
    this.readButton = elm.shadowRoot.querySelector('button[data-read-msq]')
    this.previewButton = elm.shadowRoot.querySelector('button[data-view-preview]')
    this.settingsButton = elm.shadowRoot.querySelector('button[data-settings]')
    this.settingsContainer = elm.shadowRoot.querySelector('div[data-settings-container]')

    this.#applyEditorAppearance()

    elm.shadowRoot.querySelector('button[data-download-svg]').addEventListener('click', () => {
      downloadContent({
        fileName: this.getAttribute('data-file-name') || this.id,
        dataSrc: this.svgDataSrc,
        extenstion: 'svg'
      })
    })
    elm.shadowRoot.querySelector('button[data-copy-msq]').addEventListener('click', (event) => {
      copyText({
        event,
        text: this.msqText,
        onCopyInnerHTML: doneIcon
      })
    })
    this.#wireReadingPictures()
    this.readButton.addEventListener('click', () => this.#showTextView())
    this.previewButton.addEventListener('click', () => this.#showPreviewView())
    this.settingsButton.addEventListener('click', () => this.#toggleSettingsView())

    this.#mountGenerated(generated)
    this.replaceSelf(elm)

    // Only meaningful once we are in the document: the modules observe the
    // rendered SVG and measure the textarea against real layout.
    this.editor = initializeEditor({
      shadowHost: elm,
      container: this.textContainer,
      inputText: this.msqText,
      supportedFontNames: fontNames(this.fontSourcesReference),
      previewButton: this.previewButton,
      readButton: this.readButton
    })
    this.editor.textarea.isRenderedWithLatestInputText = true
    // The settings act on the editor, so they can only be wired once it exists.
    this.#wireSettings()
    // The first #mountGenerated ran before the editor existed, so the layer
    // still holds the ref-id-less highlights initializeEditor produced.
    this.#applyRenderedHighlights()

    /*
      data-opens-with="text" opens on the source rather than the score, for pages
      that teach the language: what you type comes first, what it engraves is one
      click away. It is decided here, after the score has been laid out, because
      the text view takes its size from the score. Focus stays where it is — a
      page of examples must not scroll to whichever one opened last.
    */
    if (this.getAttribute('data-opens-with') === 'text') {
      this.#showTextView({ focus: false })
      this.#fitTextViewToText()
    }
  }

  /**
   * Editor appearance comes from custom properties rather than the stylesheet,
   * so a page can set it per element:
   *
   *   data-opens-with          "score" (the default) or "text": which view
   *                            the element shows first
   *   data-editor-height       e.g. "420px"
   *   data-editor-font-family  a CSS stack; must be monospace, or the highlight
   *                            layer stops lining up with the textarea above it
   *   data-editor-font-size    e.g. "0.9em"
   *   data-editor-font-src     URL of a font file for the first family in the
   *                            stack, registered on the document
   *   data-navigation-highlight-color
   *                            colour of the Cmd/Ctrl-click link between a word
   *                            and its glyph; distinct from
   *                            data-highlight-color, which marks playing notes
   *
   * The same properties can be set from the page on the rendered host element,
   * which wins over the :host defaults.
   */
  #applyEditorAppearance() {
    const appearance = {
      '--editor-height': this.getAttribute('data-editor-height'),
      '--editor-font-family': this.getAttribute('data-editor-font-family'),
      '--editor-font-size': this.getAttribute('data-editor-font-size'),
      '--navigation-highlight-color': this.getAttribute('data-navigation-highlight-color')
    }
    Object.entries(appearance).forEach(([ property, value ]) => {
      if (value) {
        this.wrapper.style.setProperty(property, value)
      }
    })

    const fontFamily = this.getAttribute('data-editor-font-family')
    const fontSrc = this.getAttribute('data-editor-font-src')
    if (fontFamily && fontSrc) {
      // Text is measured against the rendered font, so re-measure once it lands.
      loadFontFace(fontFamily, fontSrc).then(() => {
        if (this.editor && this.textContainer.hidden === false) {
          this.editor.adjustForScreen()
        }
      })
    }
  }

  /**
   * Replaces the SVG and the player outright rather than mutating them, so the
   * highlighter's listeners go away with the old nodes instead of stacking up
   * on every re-render.
   */
  #mountGenerated({
    svg,
    svgDataSrc,
    midiDataSrc,
    timeStampsMappedWithRefsOn,
    refsOnMappedWithTimeStamps,
    customStyles,
    highlightsHtmlBuffer,
    errors
  }) {
    this.svgDataSrc = svgDataSrc
    this.renderedHighlightsHtml = (highlightsHtmlBuffer || []).join('')
    this.svgContainer.innerHTML = svg
    this.labelScore(this.svgContainer, 'Engraved music score')

    const previousPlayer = this.wrapper.querySelector('midi-player')
    if (previousPlayer) {
      previousPlayer.remove()
    }
    const soundFont = this.getAttribute('data-sound-font')
    const midiPlayer = document.createElement('midi-player')
    midiPlayer.setAttribute('data-sound-font', soundFont || '')
    midiPlayer.setAttribute('data-src', midiDataSrc)
    this.svgContainer.after(midiPlayer)

    overrideMidiPlayerStyles(midiPlayer)
    addUtilsToMidiPlayerControlPanel(midiPlayer, [
      {
        innerHTML: downloadIcon,
        onClick: () => downloadContent({
          fileName: this.getAttribute('data-file-name') || this.id,
          dataSrc: midiDataSrc,
          extenstion: 'midi'
        })
      },
      {
        innerHTML: copyIcon,
        onClick: (event) => copyText({
          event,
          text: this.msqText,
          onCopyInnerHTML: doneIcon
        })
      }
    ])
    midiPlayer.timeStampsMappedWithRefsOn = timeStampsMappedWithRefsOn
    midiPlayer.refsOnMappedWithTimeStamps = refsOnMappedWithTimeStamps
    this.midiPlayer = midiPlayer

    this.customStyles = customStyles
    this.#attachHighlighter()

    this.updateErrors(this.host.shadowRoot, errors)
    this.#applyRenderedHighlights()
  }

  /**
   * Paint the notes as they sound, and seek by clicking one.
   *
   * Separate because the colour is taken once, when the highlighter attaches —
   * so changing it in the settings means attaching again over the same player.
   */
  #attachHighlighter() {
    attachHighlighterToMidiPlayer({
      midiPlayer: this.midiPlayer,
      svgParent: this.svgContainer,
      customStyles: this.customStyles,
      customHighlightColor: this.getAttribute('data-highlight-color')
    })
  }

  /**
   * Swaps the highlight layer for the one the worker produced.
   *
   * The typing path parses with `applyOnlyHighlightingWithoutRefIds`, which
   * emits no `ref-id` attributes — deliberately, since dropping them is part of
   * what makes it cheap enough to run per keystroke. The worker's full parse
   * does emit them, and they are what the Cmd/Ctrl-click navigation matches
   * against the SVG's `ref-ids`.
   *
   * So navigation works on a freshly rendered document and degrades as soon as
   * you type, which is why the editor shows "You have to re-render preview to
   * match the changes in the text to be able to navigate."
   */
  #applyRenderedHighlights() {
    if (!this.editor || !this.renderedHighlightsHtml) {
      return
    }
    /*
      The highlights are of the text as it was when they were generated, and the
      text can move on while the score is being laid out. Swapping in the ones
      of an older text would put words under words that are no longer there —
      the layer has to hold the same characters as the textarea. The typing
      path's own colours stand instead, and navigation already says the preview
      is out of date.
    */
    if (this.editor.textarea.value !== this.msqText) {
      return
    }
    refreshDivUnderneathTextareaWithNewHtml(
      this.editor.divUnderneathTextarea,
      this.renderedHighlightsHtml
    )
  }

  /*
    The settings sit in a view of their own rather than a panel over the score:
    the wrapper is sized to whatever is showing, so anything laid on top of it
    would either be clipped or would stretch the element.
  */
  #toggleSettingsView() {
    if (!this.settingsContainer.hidden) {
      this.settingsContainer.hidden = true
      this.#wasShowing === 'text' ? this.#showTextView() : this.#showPreviewView()
      return
    }

    this.#wasShowing = this.textContainer.hidden ? 'score' : 'text'
    this.#sizeLikeTheScore(this.settingsContainer)
    this.svgContainer.hidden = true
    this.textContainer.hidden = true
    if (this.midiPlayer) {
      this.midiPlayer.hidden = true
    }
    this.settingsContainer.hidden = false
    this.#fillSettings()
  }

  /*
    The controls say what is true now, which for the two colours means reading back
    what the element was given rather than what a picker happens to default to.
  */
  #fillSettings() {
    const at = (name) => this.settingsContainer.querySelector(`[data-setting="${name}"]`)
    at('autocomplete').checked = !this.editor.textarea.autocompleteIsOff
    at('highlighting').checked = !this.editor.divUnderneathTextarea.highlightingIsOff
    at('font-size').value = this.#editorFontSizePx()
    at('played-colour').value = this.#playedColour()
    at('reference-colour').value =
      getComputedStyle(this.host).getPropertyValue('--navigation-highlight-color').trim() || '#f5cd79'
    at('sound-font').value = this.getAttribute('data-sound-font') || ''
  }

  #playedColour() {
    return this.getAttribute('data-highlight-color') || '#C40233'
  }

  #editorFontSizePx() {
    const fontSize = getComputedStyle(this.editor.textarea).fontSize
    const px = parseFloat(fontSize)
    return Number.isFinite(px) ? Math.round(px) : 16
  }

  #wireSettings() {
    const at = (name) => this.settingsContainer.querySelector(`[data-setting="${name}"]`)

    at('autocomplete').addEventListener('change', (event) => {
      this.editor.textarea.autocompleteIsOff = !event.target.checked
    })

    at('highlighting').addEventListener('change', (event) => {
      this.editor.divUnderneathTextarea.highlightingIsOff = !event.target.checked
      // Rewrite the layer now, so the change shows without waiting for a keystroke.
      refreshDivUnderneathTextareaWithNewHtml(
        this.editor.divUnderneathTextarea,
        parsedHighlights(this.editor.textarea.value, [], this.editor.textarea.supportedFontNames).html
      )
    })

    at('font-size').addEventListener('change', (event) => {
      const px = Number.parseInt(event.target.value, 10)
      if (!Number.isFinite(px) || px < 1) {
        return
      }
      // The textarea, the highlight layer underneath it, the line-number gutter
      // and the autocomplete list all take their size from the same property, so
      // setting it once keeps them lined up.
      this.host.style.setProperty('--editor-font-size', `${px}px`)
      // The gutter is as wide as the numbers it holds, so re-measure the editor.
      this.editor.adjustForScreen()
    })

    at('played-colour').addEventListener('change', (event) => {
      /*
        The highlighter takes its colour when it is attached and keeps it, so a new
        colour means attaching again over the same player.
      */
      this.setAttribute('data-highlight-color', event.target.value)
      this.#attachHighlighter()
    })

    at('reference-colour').addEventListener('change', (event) => {
      // Live: everything that draws the box reads this property.
      this.host.style.setProperty('--navigation-highlight-color', event.target.value)
    })

    at('sound-font').addEventListener('change', (event) => {
      const soundFont = event.target.value.trim()
      this.setAttribute('data-sound-font', soundFont)
      /*
        The player lists data-sound-font among the attributes it observes, so it
        reloads its samples itself. Nothing here has to rebuild the score.
      */
      if (this.midiPlayer) {
        this.midiPlayer.setAttribute('data-sound-font', soundFont)
      }
    })
  }

  /**
   * How much room the score and its player are taking.
   *
   * Measured while they are still showing and then remembered: once they are
   * hidden they measure zero, and a view opened from another view would have
   * nothing to size itself against.
   */
  #rememberScoreSize() {
    const width = this.svgContainer.offsetWidth
    if (width > 0) {
      this.#viewSize = {
        width,
        height: this.svgContainer.offsetHeight +
          (this.midiPlayer && !this.midiPlayer.hidden ? this.midiPlayer.offsetHeight : 0)
      }
    }
    return this.#viewSize
  }

  /**
   * Give a view the size the score has, so switching between them does not
   * change the height of the element or make the page jump.
   */
  #sizeLikeTheScore(container) {
    const size = this.#rememberScoreSize()
    if (!size) {
      return
    }
    container.style.width = `${size.width}px`
    container.style.height = `${size.height}px`
  }

  #showTextView({ focus = true } = {}) {
    // The wrapper is width:max-content and the text view has no intrinsic
    // width, so without this it collapses the moment the score is hidden.
    this.#sizeLikeTheScore(this.textContainer)
    this.settingsContainer.hidden = true
    this.svgContainer.hidden = true
    this.midiPlayer.hidden = true
    this.textContainer.hidden = false
    this.readButton.hidden = true
    this.previewButton.hidden = false
    // The textarea was laid out while hidden, so it measured zero width.
    this.editor.adjustForScreen()
    if (focus) {
      this.editor.textarea.focus()
    }
    /*
      The text opens on its first line. Showing the view focuses the textarea, and
      focus takes the view to wherever the caret happens to be — so the scroll is
      set afterwards: the view opens at the top, and the caret stays where the
      reader had it.
    */
    this.editor.textarea.scrollTop = 0
    this.editor.divUnderneathTextarea.scrollTop = 0
    this.editor.lineNumbersColumn.scrollTop = 0
  }

  /*
    Opened on the text, the element would otherwise take the score's height, and a
    two-line example would sit in a box the size of its engraving. So it is fitted
    to the text instead. Collapsing the container first is what makes scrollHeight
    report the text rather than the box it currently fills.
  */
  #fitTextViewToText() {
    const textarea = this.editor.textarea
    this.textContainer.style.height = '0px'
    const textHeight = textarea.scrollHeight
    const lineHeight = parseFloat(getComputedStyle(textarea).lineHeight) || 20
    this.textContainer.style.height = `${Math.max(textHeight, lineHeight * 2) + lineHeight}px`
    this.editor.adjustForScreen()
  }

  async #showPreviewView() {
    const textarea = this.editor.textarea
    if (textarea.isRenderedWithLatestInputText !== true) {
      this.msqText = textarea.value
      this.wrapper.style.opacity = '0.5'
      try {
        this.#mountGenerated(await this.#generate(this.msqText))
        // Typing goes on while the score is laid out; what came back is of the
        // text it was asked for, and says nothing about what is there now.
        textarea.isRenderedWithLatestInputText = textarea.value === this.msqText
      } catch (error) {
        this.updateErrors(this.host.shadowRoot, [ error.message ])
      } finally {
        this.wrapper.style.removeProperty('opacity')
      }
    }
    // Hiding the button that was just activated would drop focus to the body
    // and restart Tab from the top of the page, so hand it to the button that
    // takes its place.
    const focusWasInside = this.host.shadowRoot.activeElement !== null

    // Either of the other two buttons puts the settings away: they are a view,
    // not a panel, and only one view shows at a time.
    this.settingsContainer.hidden = true
    this.textContainer.hidden = true
    this.svgContainer.hidden = false
    this.midiPlayer.hidden = false
    this.previewButton.hidden = true
    this.readButton.hidden = false

    if (focusWasInside) {
      this.readButton.focus()
    }
  }

  #wireReadingPictures() {
    const button = this.host.shadowRoot.querySelector('button[data-read-picture]')
    if (!button) {
      return
    }
    const input = this.host.shadowRoot.querySelector('input[data-picture-file]')
    const status = this.host.shadowRoot.querySelector('div[data-omr-status]')
    const stop = status.querySelector('button[data-omr-stop]')
    button.addEventListener('click', () => input.click())
    input.addEventListener('change', () => {
      const file = input.files[0]
      // the same file can be chosen again, after it was corrected
      input.value = ''
      if (file) {
        this.#readPicture(file, { button, status, stop })
      }
    })
    stop.addEventListener('click', () => {
      if (this.#readingJobId) {
        cancelReadingMusic(this, this.#readingJobId)
      } else {
        status.hidden = true
      }
    })
  }

  /*
    The text it reads replaces the editor's, the way typing would: through an
    input event, so the highlights, the line numbers and the hint that the score
    is out of date follow. Then the score of it is shown.
  */
  async #readPicture(file, { button, status, stop }) {
    if (this.#readingJobId) {
      return
    }
    const startedAt = performance.now()
    const progress = status.querySelector('progress')
    const message = status.querySelector('span[data-omr-message]')
    const jobId = crypto.randomUUID()
    this.#readingJobId = jobId
    button.disabled = true
    progress.hidden = false
    progress.removeAttribute('value')
    stop.textContent = 'Cancel'
    status.setAttribute('data-state', 'reading')
    status.hidden = false
    try {
      const reply = await readMusicFromPicture({
        element: this,
        omrModelsReference: this.getAttribute('data-omr-models'),
        picture: file,
        name: file.name,
        jobId,
        onStatus: (text) => {
          message.textContent = text
        },
        onProgress: (ratio) => {
          progress.value = ratio
        }
      })
      if (reply.status === 'cancelled') {
        message.textContent = 'Cancelled.'
        return
      }
      message.textContent = readingSummary(reply, (performance.now() - startedAt) / 1000)
      this.editor.textarea.value = reply.msqText
      this.editor.textarea.dispatchEvent(new Event('input'))
      this.editor.textarea.isRenderedWithLatestInputText = false
      await this.#showPreviewView()
    } catch (error) {
      message.textContent = `It could not be read: ${error.message}`
    } finally {
      this.#readingJobId = null
      button.disabled = false
      progress.hidden = true
      stop.textContent = 'Close'
      status.setAttribute('data-state', 'done')
    }
  }
}

customElements.define('msq-editor', MuSemantiQEditor, { extends: 'template' })
