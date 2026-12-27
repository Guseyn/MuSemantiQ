# Where to go next — MuSemantiQ docs

> Where to read next, depending on what you want to do with MuSemantiQ: learn the language, call the API, or put scores on a web page.

# Where to go next

There are several ways to use MuSemantiQ. You can pick one, or combine as many as you like. How to set up each of them is in [Full setup](https://musemantiq.com/docs/getting-started/full-setup). This page just tells you where to read next, depending on what you want to do.

## [](https://musemantiq.com/docs/getting-started/where-to-go-next#1-learn-the-language)1. Learn the language

If you want to write music, start [MSQ language](https://musemantiq.com/docs/language/first-notes) from its first page. It goes from single notes to full scores, and every example uses only what that page or an earlier one has introduced. So it reads best straight through, like a book.

## [](https://musemantiq.com/docs/getting-started/where-to-go-next#2-use-the-low-level-api)2. Use the low-level API

If you want to engrave or play music from your own code in Node.js, read [Low-Level API](https://musemantiq.com/docs/api/overview). This is the pipeline itself: setting up fonts, then parsing, styles, and SVG and MIDI for one page or many.

## [](https://musemantiq.com/docs/getting-started/where-to-go-next#3-use-the-worker-in-the-browser)3. Use the worker in the browser

If you want the same API in the browser without freezing your page, read [Worker](https://musemantiq.com/docs/worker/overview). It's the same engine inside a module worker, and you talk to it with messages.

## [](https://musemantiq.com/docs/getting-started/where-to-go-next#4-use-the-native-web-components)4. Use the native web components

If you want scores in your own pages, read [Web Components](https://musemantiq.com/docs/components/overview). A `<template is="msq-svg">` with MSQ inside it becomes a score, `msq-midi` becomes a player, `msq-svg-midi` becomes both, and `msq-editor` becomes an editor.

## [](https://musemantiq.com/docs/getting-started/where-to-go-next#5-use-the-showdown-extensions-in-markdown)5. Use the showdown extensions in markdown

If you write markdown, read [Showdown Extensions](https://musemantiq.com/docs/showdown/overview). A fenced block named after a component becomes that component, so you put music into markdown the same way you put code.

## [](https://musemantiq.com/docs/getting-started/where-to-go-next#6-use-it-in-combination-with-ehtml)6. Use it in combination with EHTML

If you want pages made of markdown files with no build at all, read [With EHTML](https://musemantiq.com/docs/ehtml/overview). Its `e-markdown` element fetches a markdown file and renders it with the showdown extensions. By the way, this is exactly how these docs are made.

## [](https://musemantiq.com/docs/getting-started/where-to-go-next#7-worked-examples)7. Worked examples

If you learn better from complete working code, there are a few places to look:

- `browser-app` is a page with every component on it. Set it up with `npm run browser-app:setup`, run it with `npm run browser-app`, and read about it in [Browser app](https://musemantiq.com/docs/examples/browser-app).
- `cli-app` is the command line, described in [CLI](https://musemantiq.com/docs/examples/cli).
- The test corpora in `test/visual-tests` and `test/audio-tests` hold almost two hundred MSQ files each, together with the SVG and MIDI they must produce. The [test viewer](https://musemantiq.com/docs/dev-tools/test-viewer) in the dev tools shows them side by side.

## [](https://musemantiq.com/docs/getting-started/where-to-go-next#8-questions-and-issues)8. Questions and issues

If something doesn't work, or you have a question or an idea, open an issue on [GitHub](https://github.com/Guseyn/MuSemantiQ/issues). Issues, suggestions and discussions are always welcome.

**Important note:** pull requests are not accepted. The [license](https://musemantiq.com/docs/reference/license) says so, and it allows forks and your own modifications instead.

Other ways to reach the author are on the [Support](https://musemantiq.com/docs/reference/support) page.

Read next: [Your first notes](https://musemantiq.com/docs/language/first-notes)
