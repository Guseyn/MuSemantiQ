# Sheet Music Recognition: Setup

<nav is="docs-contents"></nav>

Before a page can be read, recognition needs its models, and they are not in the repository. Here is how to get them and load them. What recognition reads, and how, is on the previous page: [Sheet Music Recognition](/docs/omr/overview).

## 1. What It Needs

Recognition runs neural networks, so it needs things that are not in the repository:

1. **The models**: the copista symbol detector and the evidence model, by [KobiMusic](https://kobi.music) ([copisteria](https://github.com/kobimusic/copisteria)), as ONNX files exported by [MusicOCR](https://github.com/pauldubois98/OpticalMusicRecognition).
2. **ONNX Runtime Web**, which runs them, in the browser and in Node.js alike.
3. **Tesseract**, the OCR that reads the printed words (titles, tempo marks, lyrics), with its English model.

In the browser, it also uses **pdf.js** to draw the pages of a PDF.

All of them are downloaded by one command:

```bash
npm run omr:fetch-models
```

It puts them in `src/omr/model/`:

| Folder | What | Size |
| --- | --- | --- |
| `onnx/` | the **2m** detector and the evidence model, with `copista-meta.json`, their LICENSE and NOTICE, and `manifest.json` | ~16 MB |
| `onnxruntime-web/` | ONNX Runtime Web **1.31.1**, its WebAssembly build | ~14 MB |
| `pdfjs/` | pdf.js **6.5.438** | ~2 MB |
| `tesseract/` | Tesseract **5**, its WebAssembly build from tesseract.js-core **6.1.2**, and `eng.traineddata.gz`, its English model | ~6 MB |

You can run it again at any time. A file that is already there is not downloaded again, and a download that was cut short continues where it stopped.

**Side note:** every file is pinned in `src/omr/omrModelSources.js` by its SHA-256 and size, and a file that doesn't match is never used. So the same commit always reads a page the same way.

## 2. The Larger Detector

By default you get the **2m** detector. There is a larger one, **28m** (~123 MB), which reads small and crowded notation better:

```bash
npm run omr:fetch-models -- --detector 28m
npm run omr:fetch-models -- --detector both
```

Then you pick it with `size: '28m'` when you load the models (see below).

## 3. Loading the Models

You load the models once, with `setupOmrModels`, the same way you load fonts with `setupFonts`:

```js
import { setupOmrModels } from '#msq/api.js'

const omrModels = await setupOmrModels()
```

In Node.js it reads them from `src/omr/model/`, relative to the folder you run from. You can say where they are:

```js
const omrModels = await setupOmrModels({ modelDir: '/path/to/src/omr/model', size: '28m' })
```

In the browser it can't read files, so you have to serve `src/omr/model/` and give its URL:

```js
const omrModels = await setupOmrModels({ modelUrl: '/omr-model/' })
```

The three apps of this repository already serve it at `/omr-model/`: `npm run setup:symlinks` links it into each of them.

All the settings:

| Setting | What it does | Default |
| --- | --- | --- |
| `modelDir` | Node.js: the folder with `onnx/` and `onnxruntime-web/` in it | `src/omr/model` |
| `modelUrl` | browser: the URL of that folder; required there | — |
| `size` | the detector, **2m** or **28m** | **2m** |
| `numThreads` | how many threads ONNX Runtime uses | **1** in Node.js; in the browser, its own default |
| `pdfjs` | `false` not to load pdf.js in the browser | `true` |
| `text` | `false` not to read the printed words, which saves about a second a page | `true` when `tesseract/` is there |
| `runtime` | `'purejs'` to run the networks in plain JavaScript instead of ONNX Runtime (see below) | `'onnxruntime'` |

You have to remember the following rules:

1. If you serve the models yourself, serve `.js` files as JavaScript and `.wasm` files as `application/wasm`, because the browser refuses to run them otherwise. That's also why the runtime's `.mjs` files are saved as `.js`: some servers don't know `.mjs`.
2. ONNX Runtime uses more than one thread in the browser only when the page is cross-origin isolated. One thread works everywhere, it's just slower.
3. Node.js has no canvas to draw PDF pages on, so it doesn't read PDFs at the moment. Give it the pages as images.
4. Tesseract's loader is an old-style script, not a module, so it is started with `new Function`. A page with a Content-Security-Policy has to allow `'unsafe-eval'` for that (and `'wasm-unsafe-eval'` for any WebAssembly), or set `text: false`.
5. If `tesseract/` isn't there, the words are simply not read: there is no error.

## 4. Without WebAssembly

The networks can also run in plain JavaScript, with no WebAssembly and no `onnxruntime-web/` folder, for a place where WebAssembly isn't allowed:

```js
const omrModels = await setupOmrModels({ modelUrl: '/omr-model/', runtime: 'purejs' })
```

Tesseract is WebAssembly too, so with `runtime: 'purejs'` the words are not read, unless you set `text: true`.

It's important to mention that it is about **20 times slower**: a page takes more than two minutes instead of 8 seconds, because plain JavaScript has no vector instructions to multiply with. It reads the same music. Its numbers agree with ONNX Runtime's to about a hundred-thousandth, not exactly, so a symbol the detector is equally sure of either way can come out the other way. And because a network that has started running can't be interrupted, stopping it waits until the network finishes, which here can be a minute.

## 5. Licenses

The models and recognition code are Apache-2.0, Copyright 2026 [KobiMusic](https://kobi.music) ([copisteria](https://github.com/kobimusic/copisteria)). The JavaScript port they come through, [MusicOCR](https://github.com/pauldubois98/OpticalMusicRecognition), is MIT. ONNX Runtime Web is MIT and pdf.js is Apache-2.0. Tesseract, its WebAssembly build and its English model are Apache-2.0. Each downloaded folder has its LICENSE, and `src/omr/NOTICE` says what came from where. More about that you can read [here](/docs/reference/license).

Read next: [API](/docs/omr/api)
