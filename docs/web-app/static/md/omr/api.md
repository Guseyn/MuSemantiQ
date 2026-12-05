# Sheet Music Recognition: API

<nav is="docs-contents"></nav>

Three functions read pictures of music, and all three need the models loaded with `setupOmrModels` (see [Setup](/docs/omr/setup)). They are exported from `#msq/api.js` with the rest of the [Low-Level API](/docs/api/overview), and they load recognition only when you call them first, so drawing scores doesn't get slower.

## 1. One Page

Let's start with a simple example:

```js
import fs from 'node:fs'
import { setupOmrModels, translateImageToMsq } from '#msq/api.js'

const omrModels = await setupOmrModels()
const picture = fs.readFileSync('page-1.png')

const { msqText, diagnostics } = await translateImageToMsq(picture, { omrModels })
fs.writeFileSync('page-1.msq', msqText)
```

As you can see, the picture is just the bytes of a file, PNG or JPEG. In the browser it can also be a `Blob`, a `File` from an `<input type="file">`, or an `ImageBitmap`, so any picture the browser can open works. A JPEG from a phone is turned upright first, as its EXIF data says.

The MSQ starts with a comment that lists the places to check:

```text
comment: "
omr: check these places
line 1, measure 1, stave 1, voice 1, unit 2: the duration (0.54)
line 2, measure 5, stave 1, voice 1: the voice is shorter than the measure by 1/12 of a quarter
"
```

Every line is a place where recognition was not sure (with how sure it was, from **0** to **1**), or where it had to repair something to keep the measure correct. It's very important to see these places, so read them first when you correct a page.

The options:

| Option | What it does | Default |
| --- | --- | --- |
| `omrModels` | what `setupOmrModels` returned; required | — |
| `preprocess` | `{ orientation, illumination }`: for photos, turn both on (see below) | both **false** |
| `confidenceCommentThreshold` | places read with less confidence than this are listed in the comment; **0** lists only the repairs | **0.6** |
| `pageStyles` | **false** to leave out the sizes measured on the picture (see below) | **true** |
| `backgroundColor` | the page's colour, written at the top as `background color is …`; **null** leaves it out, for MSQ's own cream | **'white'** |
| `fontSources` | what `setupFonts` returned: the page is drawn once, and `page line width` made as wide as its widest line (see below) | — |
| `name` | what to call the picture in the reading | **null** |
| `onProgress` | called with `{ stage, ratio }` as it goes, `ratio` from **0** to **1** | — |
| `signal` | an `AbortSignal` to stop it | — |

It returns an object:

| Field | What |
| --- | --- |
| `msqText` | the page as MSQ |
| `pageSchema` | the same page as a page schema, which you can draw directly |
| `customStyles` | the sizes measured on the picture, as written at the top of the MSQ |
| `reading` | everything recognition found, with how sure it was of each thing; the printed words are in its `texts` |
| `comments` | the comment at the top, as the serializer takes it |
| `diagnostics` | `valid` (the page schema passes its check), `repairs`, the `models` and picture it came from, `preprocessing`, and `timings` of each step in milliseconds (`text` is the time spent reading the words) |

The page keeps the proportions of the picture. Its sizes are measured in staff spaces, the distance between two lines of a stave, and written as styles at the top of the MSQ, so it's drawn with as many measures on a line, the staves as far apart, and the headings as big against the music as on the paper:

```text
page line width is 891
interval between staves is 5.5
interval between lines is 8
title font size is 4.1
subtitle font size is 2.5
right subtitle font size is 2.1
```

A size that comes out far from what a page has is left out, and MSQ's own is used instead. Delete any of them to get MSQ's.

MSQ spaces the notes its own way, often wider than the engraver did, and a line that doesn't fit in `page line width` is drawn past it, with a red dashed line where the width ends. Give `fontSources` (what `setupFonts` returned) and the page is drawn once, to measure it: when its widest line comes out wider than the width, the width is made as wide as that line. `msq omr` and `<template is="msq-omr">` do that for you.

## 2. Photos

A page that is straight reads best as it is. For a page that isn't, there are two steps, both off by default:

```js
const { msqText } = await translateImageToMsq(picture, {
  omrModels,
  preprocess: { orientation: true, illumination: true }
})
```

`orientation` straightens a page turned up to 5° and turns a page lying on its side. `illumination` evens out the light, so a shadow at the edge doesn't look like ink.

When to turn them on is something we measured (see [How Well It Reads](/docs/omr/accuracy)):

1. **A scan that came out crooked**: turn on both. On scans turned by 1°, the notes to correct went from 28 % to 12 %. Use them together: `illumination` alone made those scans worse.
2. **A photo from a phone**: try it without them first. The detector copes with a photo turned by a degree or two, and on our photos straightening helped one page and made another much worse, because a photo isn't turned evenly the way a scan is.
3. **A page lying on its side**: turn on `orientation`.

It cannot flatten a page that is curved or photographed at an angle at the moment, so photograph it from straight above.

## 3. Several Pages and PDFs

`translateImagesToMsqPages` reads several pictures, in their order, into one MSQ text with a page each, separated by `====next page====`:

```js
const { msqText, pages } = await translateImagesToMsqPages(
  [ page1, page2, page3 ],
  { omrModels, names: [ 'page-1.png', 'page-2.png', 'page-3.png' ] }
)
```

`pages` has what `translateImageToMsq` returns, for each page. In the browser a picture can also be a PDF, and then all its pages come in turn, drawn at **300** dpi (`dpi` changes that). `onProgress` also gets `page` and `pages`, so you can show "page 2 of 5".

**Side note:** each page is read on its own. Printed music repeats its clefs and key at the start of every line, so a page doesn't need the one before it. A tie or a slur that goes over a page turn is cut there.

## 4. Files, in Node.js

In Node.js there is one more function, which reads picture files and writes one MSQ file per page. It's not in `#msq/api.js`, because it uses `node:fs`, which the browser doesn't have:

```js
import { setupOmrModels } from '#msq/api.js'
import translateFilesToMsqPageFiles from '#msq/omr/node/translateFilesToMsqPageFiles.js'

const omrModels = await setupOmrModels()
const { pageFiles, allPagesPath } = await translateFilesToMsqPageFiles({
  inputPaths: [ 'scans/1.png', 'scans/2.png', 'scans/3.png' ],
  outputDir: 'build',
  baseName: 'sonata',
  options: { omrModels, writeAllPages: true, writeDiagnostics: true }
})
```

And as a result you get:

| File | What |
| --- | --- |
| `build/sonata-page-01.msq` … `-03.msq` | a page each, numbered so they sort in order |
| `build/sonata-page-01.omr.json` … | with `writeDiagnostics`: the reading and the diagnostics of each page |
| `build/sonata.msq` | with `writeAllPages`: all the pages in one text |

Running it again writes over those files only. The [CLI](/docs/examples/cli) does the same from the terminal, with `msq omr`.

## 5. Stopping It

It's really easy to stop a page that takes too long. Pass a `signal` and abort it:

```js
const controller = new AbortController()
setTimeout(() => controller.abort(), 30000)

try {
  await translateImageToMsq(picture, { omrModels, signal: controller.signal })
} catch (error) {
  // it throws the signal's reason, an AbortError by default
}
```

It's important to mention that a network that has started running can't be stopped, so it stops at the next step, at most a few seconds later.

## 6. How Long It Takes

A page takes about **7–8 seconds** with the 2m detector on one thread, in Node.js and in Chrome alike. The detector reads the page twice, and the evidence model reads it twice, once more after it finds bar lines it missed. Reading the printed words adds about **0.3–2 seconds**, more for a page with a lot of text; `setupOmrModels({ text: false })` skips it. In the browser, run it in a worker, so the page doesn't freeze: that's the next page.

Read next: [In a Worker](/docs/omr/worker)
