/**
 * The worker recognition runs in, apart from the one that draws.
 *
 * Reading a page takes seconds, and a worker does one thing at a time, so in
 * the drawing worker every score on the page would wait for it. This is the
 * same engine, a second instance, made only when a page imports msq-omr. It is
 * found the way worker-instance.js finds the first: two directories up from
 * this module, so the pair stays movable.
 */
const omrWorker = new Worker(
  new URL('../../worker/worker.js', import.meta.url),
  { type: 'module' }
)

export default omrWorker
