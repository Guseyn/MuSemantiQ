# Full setup — MuSemantiQ docs

> Set up MuSemantiQ in Node.js, in the browser, in a Web Worker, as web components, with showdown or with EHTML. No dependencies and no build step.

# Full setup

## [](https://musemantiq.com/docs/getting-started/full-setup#folder-structure)Folder Structure

```
├── browser-app
├── cli-app
├── coverage
├── dev-tools
├── docs
├── primary.pid
├── scripts
├── showdown-extensions
├── src
├── test
├── tools
└── web-components
```

The `src` folder has everything MSQ needs to work: the language parser, the SVG drawer and the MIDI generator. It also has `api.js`, which you call synchronously, and `worker.js`, which you use in the browser when you don't want to block the main thread.

You don't need npm here, and you don't need build scripts or pipelines. Everything is based on good old copy-paste. Depending on where you run it, you copy a few folders into the right places in your project, and you can use MSQ as it is. This is the real power of a dynamic language like JavaScript, and there is no reason to give it up for a bundler.

So, first, download the project next to your own project:

```
curl -L https://github.com/Guseyn/MuSemantiQ/archive/refs/heads/main.zip -o MuSemantiQ.zip
unzip MuSemantiQ.zip
mv MuSemantiQ-main MuSemantiQ
```

Then pick the way you want to work with the toolkit and follow its steps below. You can always combine them later.

## [](https://musemantiq.com/docs/getting-started/full-setup#natively-in-nodejs)Natively in Node.js

1. Copy `src` from `MuSemantiQ` as the `msq` folder in your project:

```
cd your-project
mkdir msq
rsync -a --delete ../MuSemantiQ/src/ msq/
```

1. Add the imports to your `package.json`, and mark the package as a module:

```
"type": "module",
"imports": {
  "#msq/drawer/*": "./msq/drawer/*",
  "#msq/language/*": "./msq/language/*",
  "#msq/midi/*": "./msq/midi/*",
  "#msq/api.js": "./msq/api.js"
}
```

This is how Node resolves the `#msq/...` imports inside the copied code.

**Important note:** without a config, `setupFonts()` looks for the fonts in `./src/drawer/font/`, and that folder exists only in `MuSemantiQ` itself. In your project, pass it a font config with paths in `./msq/drawer/font/` (see [setupFonts](https://musemantiq.com/docs/api/overview#1-setupfonts)).

1. Follow [Low-Level API](https://musemantiq.com/docs/api/overview).

## [](https://musemantiq.com/docs/getting-started/full-setup#in-browser-without-worker)In browser, without Worker

**Important note:** this way is not recommended. Everything runs on the main thread, so the page freezes while the fonts load and while a score is being engraved. Use it only when a worker is not an option for you.

1. Copy `src` from `MuSemantiQ` into your static `js` folder:

```
cd your-project
mkdir -p static/js/msq
rsync -a --delete ../MuSemantiQ/src/ static/js/msq/src
```

1. Add an import map to your page, before any module script:

```
<script type="importmap">
  {
    "imports": {
      "#msq/": "/js/msq/src/"
    }
  }
</script>
```

The import map does in the browser what `imports` in `package.json` does in Node: it lets the `#msq/…` imports inside `src` resolve. The fonts come with the copy, under `/js/msq/src/drawer/font/`.

1. Follow [Low-Level API](https://musemantiq.com/docs/api/overview#browser), the **Browser** tab.

## [](https://musemantiq.com/docs/getting-started/full-setup#in-browser-via-worker)In browser via Worker

1. Create the `msq` folder in your static `js` folder:

```
cd your-project
mkdir -p static/js/msq
```

1. Run the script:

```
# you're in the root folder of your-project
node ../MuSemantiQ/scripts/create-msq-worker.js -o static/js/msq/worker
```

It copies the whole `src` from the `MuSemantiQ` folder and rewrites the imports for you, so you can start the worker straight away:

```
const worker = new Worker('/js/msq/worker/worker.js', { type: 'module' })
```

1. Follow [Worker API](https://musemantiq.com/docs/worker/overview).

## [](https://musemantiq.com/docs/getting-started/full-setup#web-components)Web Components

The web components do their work in the worker, so you set it up first:

1. Create the `msq` folder in your static `js` folder:

```
cd your-project
mkdir -p static/js/msq
```

1. Run the script:

```
# you're in the root folder of your-project
node ../MuSemantiQ/scripts/create-msq-worker.js -o static/js/msq/worker
```

1. Copy `web-components` along with your worker:

```
# you're in the root folder of your-project
rsync -a --delete ../MuSemantiQ/web-components/ static/js/msq/web-components
```

1. Copy `language` along with your worker:

```
# you're in the root folder of your-project
rsync -a --delete ../MuSemantiQ/src/language/ static/js/msq/language
```

1. Follow [Web components' API](https://musemantiq.com/docs/components/overview).

## [](https://musemantiq.com/docs/getting-started/full-setup#showdown)Showdown

1. Follow steps 1-4 from the previous section, **Web Components**.
2. Copy `showdown-extensions` along with your worker:

```
# you're in the root folder of your-project
rsync -a --delete ../MuSemantiQ/showdown-extensions/ static/js/msq/showdown-extensions
```

1. Follow [Showdown extensions' API](https://musemantiq.com/docs/showdown/overview).

## [](https://musemantiq.com/docs/getting-started/full-setup#with-ehtml-e-markdown)With EHTML (e-markdown)

1. Follow steps 1-2 from the previous section, **Showdown**.
2. Download EHTML next to `MuSemantiQ`:

```
curl -L https://github.com/Guseyn/EHTML/archive/refs/heads/master.zip -o EHTML.zip
unzip EHTML.zip
mv EHTML-master EHTML
```

1. Copy EHTML's `src` into your static `js` folder:

```
# you're in the root folder of your-project
rsync -a --delete ../EHTML/src/ static/js/ehtml
```

EHTML already comes with showdown, in `static/js/ehtml/showdown/`, so you don't need to download it separately.

1. Follow [With EHTML](https://musemantiq.com/docs/ehtml/overview).

Read next: [Where to go next](https://musemantiq.com/docs/getting-started/where-to-go-next)
