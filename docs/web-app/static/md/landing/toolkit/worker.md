```js
// The API in a web worker: engraving never blocks the page.
// Build it once with `npm run create:msq:worker -- -o js/msq/worker`
const worker = new Worker('/js/msq/worker/worker.js', { type: 'module' })

// Every message has a name and an id; its answer comes back with the same id.
function ask (name, payload) {
  const id = crypto.randomUUID()
  return new Promise((resolve, reject) => {
    worker.addEventListener('message', function answer (event) {
      if (event.data.id !== id) return
      worker.removeEventListener('message', answer)
      event.data.status === 'ok' ? resolve(event.data) : reject(new Error(event.data.error))
    })
    worker.postMessage({ id, name, ...payload })
  })
}

// 1. Register the fonts once, under a name of your choice.
const fontConfig = await (await fetch('/js/font-config.json')).json()
await ask('fonts.setup', { fontConfig, fontSourcesReference: 'fonts' })

// 2. Ask for a score, a performance, or both.
const inputText = 'treble clef\nc d e f g'
const { svg, errors } = await ask('svg.generate', { fontSourcesReference: 'fonts', inputText })
const { midiDataSrc } = await ask('midi.generate', { inputText })

document.querySelector('#score').innerHTML = svg
```
