/**
 * The recognition models a msq-omr-models-loader registered, by name: how to
 * load them, and, once something has asked to read, the promise of them.
 *
 * They are tens of megabytes, so they are loaded only when an element first
 * reads a picture, not with the page, and once for every element on it.
 */
const omrModelsByReference = new Map()

export function registerOmrModels(reference, load) {
  if (omrModelsByReference.has(reference)) {
    throw new Error(`OMR models are already registered under "${reference}"`)
  }
  omrModelsByReference.set(reference, { load, ready: null })
}

export function omrModelsReady(reference) {
  const models = omrModelsByReference.get(reference)
  if (!models) {
    return Promise.reject(new Error(
      `No msq-omr-models-loader registered models under "${reference}": ` +
      `put the element in one with data-omr-models-reference="${reference}"`
    ))
  }
  if (!models.ready) {
    models.ready = models.load()
    // a failure is not kept: the next reading tries again
    models.ready.catch(() => {
      models.ready = null
    })
  }
  return models.ready
}
