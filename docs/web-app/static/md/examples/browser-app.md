# Browser App

<nav is="docs-contents"></nav>

<docs-feature data-feature="omr">

The browser app is one page with all the web components on it, each with two tabs, **Preview** and **Code**: the element, and the HTML that makes it. They are a score, a player, a score with a player, an editor that can also read a photo or a PDF of sheet music, and sheet music recognition, with a photo of a real page to read and compare. It runs on [nodes](https://github.com/Guseyn/nodes.js).

</docs-feature>

<docs-feature data-without-feature="omr">

The browser app is one page with all the web components on it, each with two tabs, **Preview** and **Code**: the element, and the HTML that makes it. They are a score, a player, a score with a player, and an editor. It runs on [nodes](https://github.com/Guseyn/nodes.js).

</docs-feature>

## Setup

Run it from the root of the repository, once, and again after you change `src/` or `web-components/`:

```sh
# copy the engine, the components and the fonts into the app
npm run browser-app:setup
```

It does three things:

- copies the fonts into `js/msq/worker/drawer/font/`
- copies `src/` into `static/js/msq/worker/` and `src/language/` into `static/js/msq/language/`
- copies `web-components/` into `static/js/msq/web-components/`

<docs-feature data-feature="omr">

Reading pictures needs the recognition models too, which aren't in the repository. Download them once:

```sh
# the models, ONNX Runtime Web, pdf.js and Tesseract, into src/omr/model/
npm run omr:fetch-models
```

`npm run browser-app:setup` links that folder into the app as `static/omr-model/`, which the page serves at `/omr-model/`. Without it, everything else on the page still works, and a reading says it couldn't load the models.

</docs-feature>

If you change `src/` or `web-components/` a lot, you can run `npm run watch:src` and `npm run watch:web-components`.

## Running

```sh
# start the server
npm run browser-app
```

Then open https://127.0.0.1:8888.

- The certificate is a self-signed development one, so the browser warns about it once.
- It must be run from the root of the repository, because the paths in `main.js` and `env/local.json` are relative to it.

## Structure

```
browser-app/
  nodes/                  the server library, a copy of nodes
  web-app/
    main.js               reads env/local.json and starts the server
    primary.js            the primary process, empty
    worker.js             which URLs are served from which folders
    restart.js            restarts the workers one by one
    env/local.json        host, port and certificate paths
    ssl/                  the development certificate and key
    static/
      html/index.html     the page
      css/app.css         the styles of the page
      font/               links to the fonts in src/drawer/font/
      images/omr/         the photo the recognition example reads
      omr-model/          a link to src/omr/model/, the recognition models
      js/tabs.js          the Preview and Code tabs of each example
      js/msq/             worker/, language/ and web-components/, made by the setup
      magenta-sound-font/ links to the sound fonts
      midi/               two sample MIDI files
```

- Everything in `static/js/msq/` is made by `npm run browser-app:setup`, and it's not tracked by git. If you want to modify something in the code, change `src/` and `web-components/` instead and when run `npm run browser-app:setup` again or use file watchers (`npm run watch:src` and `npm run watch:web-components`).
- `nodes/` is in git, but it's a copy of [nodes](https://github.com/Guseyn/nodes.js), refreshed with `npm run nodes:update`. Don't change it here.

Read next: [CLI](/docs/examples/cli)
