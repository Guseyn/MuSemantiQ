# Where to go next

There are several ways to use MuSemantiQ. You can pick one, or combine as many as you like. How to set up each of them is in [Full setup](/docs/getting-started/full-setup). Here I just want to tell you where to read next, depending on what you want to do.

## 1. Learn the language

If you want to write music, start [MSQ language](/docs/language/first-notes) from its first page. It goes from single notes to full scores, and every example uses only what that page or an earlier one has introduced. So it reads best straight through, like a book.

## 2. Use the low-level API

If you want to engrave or play music from your own code in Node.js, read [Low-Level API](/docs/api/overview). This is the pipeline itself: `setupFonts`, then parsing, styles, and SVG and MIDI for one page or many.

## 3. Use the worker in the browser

If you want the same API in the browser without freezing your page, read [Worker](/docs/worker/overview). It's the same engine inside a module worker, and you talk to it with messages.

## 4. Use the native web components

If you want scores in your own pages, read [Web Components](/docs/components/overview). A `<template is="msq-svg">` with MSQ inside it becomes a score, `msq-midi` becomes a player, `msq-svg-midi` becomes both, and `msq-editor` becomes an editor.

## 5. Use the showdown extensions in markdown

If you write markdown, read [Showdown Extensions](/docs/showdown/overview). A fenced block named after a component becomes that component, so you put music into markdown the same way you put code.

## 6. Use it in combination with EHTML

If you want pages made of markdown files with no build at all, read [With EHTML](/docs/ehtml/overview). Its `e-markdown` element fetches a markdown file and renders it with the showdown extensions. By the way, this is exactly how these docs are made.

## 7. Worked examples

If you learn better from complete working code, there are a few places to look:

- `browser-app` is a page with every component on it. Set it up with `npm run browser-app:setup`, run it with `npm run browser-app`, and read about it in [Browser app](/docs/examples/browser-app).
- `cli-app` is the command line, described in [CLI](/docs/examples/cli).
- The test corpora in `test/visual-tests` and `test/audio-tests` hold almost two hundred MSQ files each, together with the SVG and MIDI they must produce. The [test viewer](/docs/dev-tools/test-viewer) in the dev tools shows them side by side.

## 8. Questions and issues

If something doesn't work, or you have a question or an idea, open an issue on [GitHub](https://github.com/Guseyn/MuSemantiQ/issues). I'm always glad to see issues, suggestions and discussions.

**Important note:** I don't accept pull requests. The [license](/docs/reference/license) says so, and it allows forks and your own modifications instead.

Before asking, please check [FAQ and limitations](/docs/reference/faq). I list there the things MuSemantiQ doesn't do at the moment.

<docs-feature data-feature="omr">

## 9. Read printed music

If you have a score on paper, read [Sheet Music Recognition](/docs/omr/overview). It reads a picture or a PDF of printed music and writes it as MSQ, with the places to check listed at the top, so you correct it instead of typing it.

</docs-feature>

Read next: [Your first notes](/docs/language/first-notes)
