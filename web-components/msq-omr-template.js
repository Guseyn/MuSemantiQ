import MSQTemplateElement from '#msq/web-components/msq-template.js'
import '#msq/web-components/msq-editor-template.js'
import readMusicFromPicture, { cancelReadingMusic, readingSummary } from '#msq/web-components/utils/readMusicFromPicture.js'
import escapedHtml from '#msq/web-components/utils/escapedHtml.js'

import omrCss from '#msq/web-components/css/omr.js'

const VIEWS = [ 'picture', 'msq', 'both' ]

/**
 * Sheet music recognition: a picture of printed music, read into MSQ, and the
 * MSQ shown in a msq-editor, so it can be compared with the picture and
 * corrected where it reads the page wrong.
 *
 * Three views, as tabs, each the whole width: the picture, the MSQ, and both
 * side by side. The picture is the one at data-src, or one chosen or dropped on
 * it: an image, or a PDF (all of its pages are read, each into an editor of
 * its own). It is read when the button says so, not on load: that takes seconds, and the models it
 * needs are tens of megabytes. While it reads, a card in the middle shows how
 * far along it is and can cancel it; then the MSQ view opens.
 *
 * Reading runs in the recognition worker, with the models a
 * msq-omr-models-loader registered under data-omr-models; the editor draws in
 * the other one, with the fonts under data-font-sources.
 *
 * The editor is put in the light DOM of the element and shown through a slot:
 * it is itself a <template is="msq-editor">, and the polyfill Safari needs for
 * those only sees the document.
 */
class MuSemantiQOMR extends MSQTemplateElement {
  #picture = null
  #jobId = null

  async render() {
    const omrModelsReference = this.getAttribute('data-omr-models')
    if (!omrModelsReference) {
      throw new Error('<template is="msq-omr"> must have a "data-omr-models" attribute matching a "data-omr-models-reference" declared on a msq-omr-models-loader')
    }
    const fontSourcesReference = this.requiredFontSourcesReference()
    const src = this.getAttribute('data-src')
    const alt = this.getAttribute('data-alt') || 'The sheet music to read'

    const elm = this.createShadowHost({
      renderedBy: 'msq-omr',
      label: 'Sheet music recognition',
      styles: [ omrCss ],
      html: /*html*/`
        <div data-inner-wrapper data-omr>
          <div data-bar>
            <div role="tablist" aria-label="Views">
              <button type="button" role="tab" data-view-tab="picture" aria-selected="true">Picture</button>
              <button type="button" role="tab" data-view-tab="msq" aria-selected="false" tabindex="-1" disabled>MSQ</button>
              <button type="button" role="tab" data-view-tab="both" aria-selected="false" tabindex="-1" disabled>Side by side</button>
            </div>
            <div data-controls role="toolbar" aria-label="Recognition">
              <label data-button>
                Choose a picture
                <input type="file" accept="image/*,application/pdf" data-file>
              </label>
              <button type="button" data-read disabled>Read the music</button>
            </div>
          </div>
          <p data-message aria-live="polite" hidden></p>
          <div data-views data-view="picture">
            <div data-picture-pane role="tabpanel" aria-label="Picture">
              <div data-picture tabindex="0" role="group" aria-label="The picture">
                <p data-hint>Choose a picture of printed music, or drop one here.</p>
                <img data-image alt="${escapedHtml(alt)}" hidden>
              </div>
            </div>
            <div data-result-pane role="tabpanel" aria-label="MSQ">
              <slot></slot>
            </div>
            <div data-reading role="status" hidden>
              <div data-reading-card>
                <p data-reading-message></p>
                <progress data-progress max="1"></progress>
                <button type="button" data-cancel>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      `
    })
    const root = elm.shadowRoot
    const find = (selector) => root.querySelector(selector)
    const view = {
      host: elm,
      tabs: [ ...root.querySelectorAll('button[data-view-tab]') ],
      views: find('div[data-views]'),
      file: find('input[data-file]'),
      read: find('button[data-read]'),
      cancel: find('button[data-cancel]'),
      picture: find('div[data-picture]'),
      hint: find('p[data-hint]'),
      image: find('img[data-image]'),
      reading: find('div[data-reading]'),
      readingMessage: find('p[data-reading-message]'),
      progress: find('progress[data-progress]'),
      message: find('p[data-message]')
    }

    this.#wireTabs(view)
    view.file.addEventListener('change', () => {
      if (view.file.files[0]) {
        this.#choose(view, view.file.files[0], view.file.files[0].name)
      }
      // the same file can be chosen again
      view.file.value = ''
    })
    view.picture.addEventListener('dragover', (event) => {
      event.preventDefault()
      view.picture.setAttribute('data-dragging', '')
    })
    view.picture.addEventListener('dragleave', () => view.picture.removeAttribute('data-dragging'))
    view.picture.addEventListener('drop', (event) => {
      event.preventDefault()
      view.picture.removeAttribute('data-dragging')
      const file = event.dataTransfer.files[0]
      if (file) {
        this.#choose(view, file, file.name)
      }
    })
    view.read.addEventListener('click', () => this.#read(view, omrModelsReference, fontSourcesReference))
    view.cancel.addEventListener('click', () => this.#cancel())

    this.replaceSelf(elm)

    if (src) {
      try {
        const response = await fetch(src)
        if (!response.ok) {
          throw new Error(`${response.status}`)
        }
        this.#choose(view, await response.blob(), src.split('/').pop())
      } catch (error) {
        this.#say(view, `The picture could not be loaded (${error.message}).`)
      }
    }
  }

  /* Tabs as the ARIA pattern has them: arrows move between the ones that can be chosen. */
  #wireTabs(view) {
    view.tabs.forEach((tab) => {
      tab.addEventListener('click', () => this.#showView(view, tab.getAttribute('data-view-tab')))
      tab.addEventListener('keydown', (event) => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') {
          return
        }
        const enabled = view.tabs.filter((one) => !one.disabled)
        const at = enabled.indexOf(tab)
        const next = enabled[(at + (event.key === 'ArrowRight' ? 1 : enabled.length - 1)) % enabled.length]
        this.#showView(view, next.getAttribute('data-view-tab'))
        next.focus()
      })
    })
  }

  #showView(view, name) {
    if (!VIEWS.includes(name)) {
      return
    }
    view.views.setAttribute('data-view', name)
    view.tabs.forEach((tab) => {
      const selected = tab.getAttribute('data-view-tab') === name
      tab.setAttribute('aria-selected', String(selected))
      tab.tabIndex = selected ? 0 : -1
    })
  }

  #say(view, text) {
    view.message.textContent = text
    view.message.hidden = !text
  }

  #choose(view, blob, name) {
    this.#picture = { blob, name }
    if (view.image.src) {
      URL.revokeObjectURL(view.image.src)
    }
    const isImage = blob.type.startsWith('image/')
    if (isImage) {
      view.image.src = URL.createObjectURL(blob)
    } else {
      view.image.removeAttribute('src')
    }
    view.image.hidden = !isImage
    view.hint.hidden = isImage
    view.hint.textContent = isImage ? '' : `${name}: every page of it will be read.`
    view.read.disabled = false
    this.#say(view, '')
    this.#showView(view, 'picture')
  }

  async #read(view, omrModelsReference, fontSourcesReference) {
    if (!this.#picture || this.#jobId) {
      return
    }
    const startedAt = performance.now()
    view.read.disabled = true
    view.progress.removeAttribute('value')
    view.reading.hidden = false
    this.#say(view, '')
    this.#showView(view, 'picture')
    view.cancel.focus()
    const jobId = crypto.randomUUID()
    this.#jobId = jobId
    try {
      const reply = await readMusicFromPicture({
        element: this,
        omrModelsReference,
        picture: this.#picture.blob,
        name: this.#picture.name,
        jobId,
        onStatus: (message) => {
          view.readingMessage.textContent = message
        },
        onProgress: (ratio) => {
          view.progress.value = ratio
        }
      })
      if (reply.status === 'cancelled') {
        this.#say(view, 'Cancelled.')
        return
      }
      this.#say(view, readingSummary(reply, (performance.now() - startedAt) / 1000))
      // a text of its own for each page, with its own sizes, in an editor of its own
      const pageTexts = reply.pages && reply.pages.length > 1 ? reply.pages.map((page) => page.msqText) : [ reply.msqText ]
      const fitted = await Promise.all(pageTexts.map((msqText) => this.#fitted(msqText, fontSourcesReference)))
      this.#showMsq(view, fitted, fontSourcesReference)
    } catch (error) {
      this.#say(view, `It could not be read: ${error.message}`)
    } finally {
      if (this.#jobId === jobId) {
        this.#jobId = null
      }
      view.reading.hidden = true
      view.read.disabled = false
    }
  }

  /*
    The text with its line width made as wide as MSQ draws its widest line, so
    that no line runs past it: the worker that draws has the fonts to measure
    with. Should that fail, the text is shown as it was read.
  */
  async #fitted(msqText, fontSourcesReference) {
    try {
      const reply = await this.requestFromWorker({ name: 'omr.fit', inputText: msqText, fontSourcesReference }, { id: crypto.randomUUID() })
      return typeof reply.msqText === 'string' ? reply.msqText : msqText
    } catch {
      return msqText
    }
  }

  #cancel() {
    if (!this.#jobId) {
      return
    }
    cancelReadingMusic(this, this.#jobId)
  }

  /*
    New editors each time: an editor renders once, from the text it starts
    with. The MSQ view is opened first, so the editors are laid out while they
    can be seen: an editor measures itself as it renders. One editor for each
    page, under "Page 2 of 3", named "<file name>-page-2" when the element has
    a file name.
  */
  #showMsq(view, pageTexts, fontSourcesReference) {
    view.tabs.forEach((tab) => {
      tab.disabled = false
    })
    this.#showView(view, 'msq')
    const fileName = this.getAttribute('data-file-name')
    const several = pageTexts.length > 1
    const holders = pageTexts.map((msqText, index) => {
      const holder = document.createElement(several ? 'section' : 'div')
      const label = several ? `Page ${index + 1} of ${pageTexts.length}` : ''
      holder.innerHTML = /*html*/`
        ${several ? `<p data-omr-page-label><strong>${label}</strong></p>` : ''}
        <template is="msq-editor" data-font-sources="${escapedHtml(fontSourcesReference)}"></template>
      `
      if (several) {
        holder.setAttribute('data-omr-page', '')
        holder.setAttribute('aria-label', label)
      }
      const editor = holder.querySelector('template')
      if (fileName) {
        editor.setAttribute('data-file-name', several ? `${fileName}-page-${index + 1}` : fileName)
      }
      editor.content.textContent = msqText
      return holder
    })
    view.host.replaceChildren(...holders)
  }
}

customElements.define('msq-omr', MuSemantiQOMR, { extends: 'template' })
