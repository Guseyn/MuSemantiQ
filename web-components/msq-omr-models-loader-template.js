import MSQTemplateElement from '#msq/web-components/msq-template.js'
import omrWorker from '#msq/web-components/utils/omr-worker-instance.js'
import { registerOmrModels } from '#msq/web-components/utils/omrModels.js'

/**
 * Registers the sheet music recognition models under a name, then unwraps its
 * own content.
 *
 * Unlike the font loader, it unwraps at once and loads nothing yet: the models
 * are tens of megabytes, and many pages never read a picture. They are loaded
 * into the recognition worker the first time an element inside (msq-omr, or a
 * msq-editor with data-omr-models) reads one.
 *
 * The model config is what setupOmrModels takes in the browser, inline as JSON
 * or from a URL: { "modelUrl": "/omr-model/" } at least.
 */
class MuSemantiQOmrModelsLoader extends MSQTemplateElement {
  async render() {
    if (this.hasAttribute('data-omr-model-config') && this.hasAttribute('data-omr-model-config-src')) {
      throw new Error('msq-omr-models-loader cannot have both "data-omr-model-config-src" and "data-omr-model-config" attributes to avoid confusion.')
    }
    if (!this.hasAttribute('data-omr-model-config') && !this.hasAttribute('data-omr-model-config-src')) {
      throw new Error('msq-omr-models-loader must have attribute "data-omr-model-config-src" or "data-omr-model-config"')
    }
    const omrModelsReference = this.getAttribute('data-omr-models-reference')
    if (!omrModelsReference) {
      throw new Error('msq-omr-models-loader must have "data-omr-models-reference" attribute, so that msq-omr elements can use it')
    }

    registerOmrModels(omrModelsReference, () => this.#load(omrModelsReference))

    const contentNode = document.importNode(this.content, true)
    this.parentNode.replaceChild(contentNode, this)
  }

  async #load(omrModelsReference) {
    const modelConfigSrc = this.getAttribute('data-omr-model-config-src')
    let modelConfig
    if (modelConfigSrc) {
      const response = await fetch(modelConfigSrc)
      if (!response.ok) {
        throw new Error(`OMR model config could not be loaded: ${response.status}`)
      }
      modelConfig = await response.json()
    } else {
      modelConfig = JSON.parse(this.getAttribute('data-omr-model-config'))
    }
    await this.requestFromWorker({ name: 'omr.setup', omrModelsReference, modelConfig }, { via: omrWorker })
  }
}

customElements.define('msq-omr-models-loader', MuSemantiQOmrModelsLoader, { extends: 'template' })
