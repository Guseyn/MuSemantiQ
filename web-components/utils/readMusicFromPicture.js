import omrWorker from '#msq/web-components/utils/omr-worker-instance.js'
import { omrModelsReady } from '#msq/web-components/utils/omrModels.js'

// Jobs cancelled before the worker had them: while the models were loading.
const cancelledBeforeStart = new Set()

/**
 * Reads a picture of printed music, an image or a PDF (every page of it), into
 * MSQ, in the recognition worker, with the models registered under
 * `omrModelsReference`. Shared by msq-omr and msq-editor.
 *
 * `element` is the msq element asking, whose requestFromWorker sends the job;
 * `jobId` names the job, so cancelReadingMusic can stop it. `onStatus` is told
 * what is happening in words, `onProgress` how far along it is, from 0 to 1.
 * Resolves with the worker's reply: { status: 'ok', msqText, pages } or
 * { status: 'cancelled' }.
 */
export default async function readMusicFromPicture({ element, omrModelsReference, picture, name, jobId, onStatus, onProgress }) {
  try {
    onStatus('Loading the recognition models…')
    await omrModelsReady(omrModelsReference)
    const buffer = await picture.arrayBuffer()
    if (cancelledBeforeStart.has(jobId)) {
      return { status: 'cancelled' }
    }
    onStatus('Reading the music…')
    return await sendJob({ element, omrModelsReference, buffer, name, jobId, onStatus, onProgress })
  } finally {
    cancelledBeforeStart.delete(jobId)
  }
}

function sendJob({ element, omrModelsReference, buffer, name, jobId, onStatus, onProgress }) {
  return element.requestFromWorker({
    name: 'omr.translate.pages',
    omrModelsReference,
    pictures: [ buffer ],
    options: { names: [ name ] }
  }, {
    via: omrWorker,
    id: jobId,
    // the bytes are moved to the worker, not copied
    transfer: [ buffer ],
    onProgress: ({ ratio, page, pages }) => {
      onProgress(ratio)
      // page counts from 1; pages is null while a PDF's pages are still being drawn
      onStatus(pages > 1 ? `Reading page ${page} of ${pages}…` : 'Reading the music…')
    }
  })
}

/*
  Stops a reading at its next step, or before it starts, if the models are
  still loading; the reading itself then resolves as cancelled.
*/
export function cancelReadingMusic(element, jobId) {
  cancelledBeforeStart.add(jobId)
  return element.requestFromWorker({ name: 'omr.cancel', jobId }, { via: omrWorker, id: crypto.randomUUID() })
}

/* What a finished reading says: how long it took, and how much there is to check. */
export function readingSummary(reply, seconds) {
  const checks = reply.pages.reduce((sum, page) => sum + page.diagnostics.repairs.length, 0)
  return `Read in ${seconds.toFixed(1)} s. ` + (checks > 0
    ? `${checks} ${checks === 1 ? 'place' : 'places'} to check, listed in the comment at the top of the MSQ.`
    : 'Nothing was read with doubt.')
}
