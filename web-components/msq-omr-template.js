import MSQTemplateElement from '#msq/web-components/msq-template.js'
import '#msq/web-components/msq-editor-template.js'
import readMusicFromPicture, { cancelReadingMusic, readingSummary } from '#msq/web-components/utils/readMusicFromPicture.js'
import escapedHtml from '#msq/web-components/utils/escapedHtml.js'

import omrCss from '#msq/web-components/css/omr.js'

/**
 * Sheet music recognition: a picture of printed music, read into MSQ, and the
 * MSQ shown in a msq-editor beside the picture, so the two can be compared and
 * the MSQ corrected where it reads the page wrong.
 *
 * The picture is the one at data-src, or one chosen or dropped on it: an image,
 * or a PDF (all of its pages are read, into one text). It is read when the
 * button says so, not on load: that takes seconds, and the models it needs are
 * tens of megabytes. Reading runs in the recognition worker, with the models a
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
          <div data-picture-panel>
            <div data-controls role="toolbar" aria-label="Recognition">
              <label data-button>
                Choose a picture
                <input type="file" accept="image/*,application/pdf" data-file>
              </label>
              <button type="button" data-read disabled>Read the music</button>
              <button type="button" data-cancel hidden>Cancel</button>
            </div>
            <div data-picture tabindex="0" role="group" aria-label="The picture">
              <p data-hint>Choose a picture of printed music, or drop one here.</p>
              <img data-image alt="${escapedHtml(alt)}" hidden>
            </div>
            <div data-status>
              <progress data-progress max="1" value="0" hidden></progress>
              <p data-message aria-live="polite"></p>
            </div>
          </div>
          <div data-result>
            <p data-result-hint>The MSQ it reads will be here, in an editor, to correct by the picture.</p>
            <slot></slot>
          </div>
        </div>
      `
    })
    const root = elm.shadowRoot
    const find = (selector) => root.querySelector(selector)
    const view = {
      host: elm,
      file: find('input[data-file]'),
      read: find('button[data-read]'),
      cancel: find('button[data-cancel]'),
      picture: find('div[data-picture]'),
      hint: find('p[data-hint]'),
      image: find('img[data-image]'),
      progress: find('progress[data-progress]'),
      message: find('p[data-message]'),
      resultHint: find('p[data-result-hint]')
    }

    view.file.addEventListener('change', () => {
      if (view.file.files[0]) {
        this.#choose(view, view.file.files[0], view.file.files[0].name)
      }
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
        view.message.textContent = `The picture could not be loaded (${error.message}).`
      }
    }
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
    view.message.textContent = ''
  }

  async #read(view, omrModelsReference, fontSourcesReference) {
    if (!this.#picture || this.#jobId) {
      return
    }
    const startedAt = performance.now()
    view.read.disabled = true
    view.cancel.hidden = false
    view.progress.hidden = false
    view.progress.removeAttribute('value')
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
          view.message.textContent = message
        },
        onProgress: (ratio) => {
          view.progress.value = ratio
        }
      })
      if (reply.status === 'cancelled') {
        view.message.textContent = 'Cancelled.'
        return
      }
      view.message.textContent = readingSummary(reply, (performance.now() - startedAt) / 1000)
      this.#showMsq(view, reply.msqText, fontSourcesReference)
    } catch (error) {
      view.message.textContent = `It could not be read: ${error.message}`
    } finally {
      if (this.#jobId === jobId) {
        this.#jobId = null
      }
      view.read.disabled = false
      view.cancel.hidden = true
      view.progress.hidden = true
    }
  }

  #cancel() {
    if (!this.#jobId) {
      return
    }
    cancelReadingMusic(this, this.#jobId)
  }

  /* A new editor each time: an editor renders once, from the text it starts with. */
  #showMsq(view, msqText, fontSourcesReference) {
    const holder = document.createElement('div')
    holder.innerHTML = /*html*/`<template is="msq-editor" data-font-sources="${escapedHtml(fontSourcesReference)}"></template>`
    const editor = holder.firstElementChild
    const fileName = this.getAttribute('data-file-name')
    if (fileName) {
      editor.setAttribute('data-file-name', fileName)
    }
    editor.content.textContent = msqText
    view.host.replaceChildren(holder)
    view.resultHint.hidden = true
  }
}

customElements.define('msq-omr', MuSemantiQOMR, { extends: 'template' })
