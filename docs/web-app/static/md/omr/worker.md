# Sheet Music Recognition in a Worker

<nav is="docs-contents"></nav>

A page takes seconds to read, so in the browser it runs in the [Worker](/docs/worker/overview), the same one that draws scores. It talks the same way: every message has a `name` and an `id`, and the worker replies with the same `id`.

**Side note:** if you don't want to write this code, the [web components](/docs/omr/components) do it for you: `<template is="msq-omr">` reads a picture and shows the MSQ in an editor, to compare with the picture, and `<template is="msq-editor" data-omr-models>` gets a button that reads a picture into its text. They run recognition in a worker of their own, as recommended below.

## 1. Setup

The worker you generate with `create-msq-worker.js` already has recognition in it. The models are not in it: they are big, and they are not modules. You serve them yourself, as a folder:

```sh
# in MuSemantiQ: download the models, ONNX Runtime Web and pdf.js into src/omr/model
npm run omr:fetch-models
# in your project: serve that folder, for example at /omr-model/
ln -s ../MuSemantiQ/src/omr/model static/omr-model
```

As you remember from [Setup](/docs/omr/setup), your server has to send `.js` as JavaScript and `.wasm` as `application/wasm`.

**Important note:** run recognition in a worker of its own, not in the one that draws. A worker does one thing at a time, so while it reads a page for 8 seconds, a score you ask it to draw waits for 8 seconds too. Two workers are just two `new Worker(…)` calls.

## 2. A Full Example

Let's take a look at a page that reads a picture you pick, shows the progress, and lets you cancel:

```html
<input id="picture" type="file" accept="image/*,application/pdf">
<button id="cancel">Cancel</button>
<progress id="progress" max="1" value="0"></progress>
<pre id="msq"></pre>

<script type="module">
  const worker = new Worker('/js/msq/worker/worker.js', { type: 'module' })
  const waiting = new Map()

  worker.onmessage = (event) => {
    const { id, status } = event.data
    if (status === 'progress') {
      document.getElementById('progress').value = event.data.ratio
      return
    }
    waiting.get(id)?.(event.data)
    waiting.delete(id)
  }

  function request (message, transfer = []) {
    const id = message.id ?? crypto.randomUUID()
    return new Promise((resolve) => {
      waiting.set(id, resolve)
      worker.postMessage({ ...message, id }, transfer)
    })
  }

  // once: load the models, and name them
  await request({ name: 'omr.setup', omrModelsReference: 'main', modelConfig: { modelUrl: '/omr-model/' } })

  let jobId = null
  document.getElementById('picture').onchange = async (event) => {
    const file = event.target.files[0]
    const picture = await file.arrayBuffer()
    jobId = crypto.randomUUID()
    // the bytes are moved to the worker, not copied
    const reply = await request({
      id: jobId,
      name: 'omr.translate.pages',
      omrModelsReference: 'main',
      pictures: [ picture ],
      options: { names: [ file.name ] }
    }, [ picture ])
    if (reply.status === 'ok') {
      document.getElementById('msq').textContent = reply.msqText
    } else if (reply.status === 'cancelled') {
      document.getElementById('msq').textContent = 'Cancelled.'
    } else {
      document.getElementById('msq').textContent = reply.error
    }
  }

  document.getElementById('cancel').onclick = () => {
    request({ name: 'omr.cancel', jobId })
  }
</script>
```

As you may notice, the page uses `omr.translate.pages` even for one picture, because then a PDF works too: all its pages come back, in one text (`msqText`, which this page shows) and each in its own (`pages[i].msqText`, with its own sizes; `<template is="msq-omr">` shows these, an editor for each).

## 3. Messages

| Message | Fields | Replies |
| --- | --- | --- |
| `omr.setup` | `omrModelsReference`: a name you pick; `modelConfig`: as for `setupOmrModels` | `{ status: 'ok' }`. A name already set up is kept, not loaded again |
| `omr.translate` | `omrModelsReference`; `picture`: an `ArrayBuffer` (or a `Blob`); `options` | `{ status: 'ok', msqText, diagnostics }` |
| `omr.translate.pages` | `omrModelsReference`; `pictures`: an array of them; `options`, with also `names` and `dpi` | `{ status: 'ok', msqText, pages }`, `pages` holding `{ msqText, diagnostics }` for each page |
| `omr.fit` | `inputText`: MSQ that recognition wrote; `fontSourcesReference`: fonts set up in **this** worker | `{ status: 'ok', msqText }`, with each page's `page line width` as wide as its widest line drawn. Send it to the worker that draws, which has the fonts |
| `omr.cancel` | `jobId`: the `id` of the message to stop | `{ status: 'ok', cancelled }`; the job itself replies `{ status: 'cancelled' }` |

`options` can have `preprocess`, `confidenceCommentThreshold` and `name`, as in the [API](/docs/omr/api), and `withReading: true` to also get each page's `reading` back. Without it, the reading stays in the worker, because it can be large.

While a job runs, the worker sends `{ id, status: 'progress', stage, ratio }` for it, `ratio` going from **0** to **1** (and `page` and `pages` for `omr.translate.pages`). Something that went wrong comes back as `{ id, error }`, as with every other message.

**Side note:** a running network can't be interrupted, so `omr.cancel` stops the job at its next step. The worker gives itself a turn between steps to take the message, so that takes a second or two at most.

Read next: [Web Components](/docs/omr/components)
