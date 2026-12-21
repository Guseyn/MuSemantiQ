# Changelog — MuSemantiQ docs

> Documentation for MuSemantiQ: the MSQ language, the JavaScript API, the web components and the tools.

# Changelog

What changed, newest first. There are no releases yet: the version in `package.json` has been **1.0.0** since the file was added, there are no git tags, and `msq --version` prints that same **1.0.0**. So this list is grouped by date, and it is taken from the commit history of the repository.

Anything that breaks existing documents or existing pages is marked **Breaking**.

## [](https://musemantiq.com/docs/reference/changelog#1-how-this-list-is-kept)1. How this list is kept

> **TO WRITE**  how a version will be decided once there are releases how this list is kept up to date from then on

## [](https://musemantiq.com/docs/reference/changelog#2-the-changes)2. The changes

### [](https://musemantiq.com/docs/reference/changelog#2026-12-05)2026-12-05

- The CLI asks its questions for sheet music recognition too: `msq omr` with no pictures, in a terminal, or **MSQ, from pictures of sheet music** among `msq`'s own questions. See [CLI](https://musemantiq.com/docs/examples/cli).
- Sheet music recognition takes digits in a row over the notes of a sequence as fingerings (two over neighbouring notes, or three or more, one by one or over every other note), not as a tuplet over each note (`fingeringRows`). The Rondo's *5 · 4 · 3* over six sixteenths is no longer read as tuplets.
- `<template is="msq-omr">` shows a picture of several pages (a PDF) in an editor for each page, under *Page 1 of 3* and so on, each with its own sizes, instead of all the pages in one editor.
- Sheet music recognition reads metronome marks on small pages, where the "=" blurs into one blot and the digits touch: the "=" and the number OCR read stand in (the Rondo's *♪ = 168*).
- Sheet music recognition keeps a dynamic on the first note of a page; it was left out. Of two dynamics nearest the same note, the second goes on the nearest note without one, instead of being left out.
- The 28m detector is measured: 8 to 9 times slower than 2m, and not better on the whole (Rondo photos 7.0 % against 4.8 %, generated pages 8.8 % against 9.5 %); see [How Well It Reads](https://musemantiq.com/docs/omr/accuracy).
- The MSQ that sheet music recognition writes starts with `background color is white`, so the page is drawn white, like paper (`backgroundColor: null` leaves it out).
- Sheet music recognition reads measure numbers as measure numbers (`measure numbers for first measures`, or `for all measures`, above or below), not as text; a page numbered from another measure than 1 is listed with the places to check. Digits over the notes one by one are fingerings, written `with text "3" above` on their notes, and a tuplet the reader made of fingered notes is plain notes again. A "Ped." read as a word, where the symbol detector missed the sign, is a pedal.
- The serializer writes the structure whole: every measure opens with `measure`, the first of a line too, and every voice with `voice`, the first too. A note of an eighth or shorter that ends a beamed group, or that the page says isn't beamed, says `not beamed with next` (was `not beamed`).
- **Breaking**: after `new line`, a `measure` followed by a key or time signature no longer opens an extra empty measure. A key or a time signature `for each line`, which a line's first measure gets by itself, is changed by that measure's own command, after `measure` or another setting, until its music starts. A document that counted the empty measure (`crescendo in second measure`, say) counts one fewer now.
- Sheet music recognition makes `page line width` as wide as the widest line MSQ draws, when its spacing needs more room than the picture's line had, so no line runs past the width with a red dashed line. It draws the page once to measure it: with `fontSources` in `translateImageToMsq`'s options, in `msq omr`, and in `<template is="msq-omr">` (the worker that draws fits it, through the new `omr.fit` event).
- Sheet music recognition reads beamed groups that cross to the other stave: their long stems are no longer taken for bar lines, which cut one measure into several, and a note under a beam printed over the other stave gets its value from the beams by its stem, instead of being read as a quarter, and the notes of the group follow each other in time. Chords with a second in them, whose heads sit on both sides of the stem, are read as one chord instead of two notes one after the other. A clef read inside a measure that is the clef already in force (a key signature changing there, read as one) is left out.
- Sheet music recognition also reads treble clefs with an 8 or a 15 the detector misses, grace notes it reads as ordinary ones (by their smaller heads), the heads of a grace chord, a key signature changing inside a measure, and a note centred in its measure over another voice. A beamed group across two staves is written as one group, with the other stave's notes `on next stave` or `on previous stave`.
- The OMR benchmark has a new set, `visual`: every visual test, drawn by MSQ (`npm run omr:benchmark:draw-visual`, then `npm run omr:benchmark -- --set=visual`). Its scorer counts the notes printed: breath marks, arpeggios, glissandos and tremolos no longer add or move notes, and a measure with nothing in it isn't counted.
- Sheet music recognition reads a chord printed across the two staves of a piano part, with one stem, as one chord: the notes of the other stave are written `on next stave` or `on previous stave`. Before, it was two chords, one on each stave. It is found on the picture, by the stem that crosses the gap between the staves, so the models are the same.
- Sheet music recognition keeps the proportions of the page: the line width, the space between staves and between lines, and the font sizes of the title and the subtitles are measured on the picture, in staff spaces, and written as styles at the top of the MSQ. `pageStyles: false` leaves them out. A heading of several lines keeps its line breaks, and the composer's years are kept under the name.
- Sheet music recognition writes what the picture leaves out the way an engraver would: every voice, not only the first, is filled with rests where it skips time, so the voices of a stave stay in line (in a tuplet where plain rests can't make the time); with two voices, the rests of the first are drawn high and those of the second low. Beams read on each note are made to agree, never run past the end of a measure, and can go over a rest; the stems of a beamed group point one way; staccatos, accents and tenutos sit by the head, away from the stem.
- The docs of `<template is="msq-omr-models-loader">` and `<template is="msq-omr">` are in [Sheet Music Recognition](https://musemantiq.com/docs/omr/components) now, and its pipeline diagram has the docs' colours.
- A note tied into a chord no longer stops the score from being drawn when the note it is tied to isn't the chord's last one ("Cannot read properties of undefined (reading 'leftJunctionPoints')"). Recognition writes such ties often, so a page read from a picture could fail to show.
- `<template is="msq-omr">` shows its picture, the MSQ, or both side by side, as tabs, each the whole width; while it reads, a card in the middle of the window shows the progress. The editor's picture button shows its progress the same way. In the browser app, each example has a **Preview** and a **Code** tab, and the editor's whole source is in its **Code** tab.
- Two new web components for sheet music recognition: `<template is="msq-omr-models-loader">` names the recognition models, and loads them only when a picture is first read; `<template is="msq-omr">` reads a photo or a PDF and shows the MSQ in an editor beside the picture, to compare and correct. `<template is="msq-editor">` has a new attribute, `data-omr-models`, which adds a toolbar button that reads a picture into its text. Recognition runs in a worker of its own. The browser app shows both, with a photo of a page of Clementi to read.
- The docs' Contents lists no longer number twice the sections that carry their own number, and Sheet Music Recognition is after With EHTML in the sidebar.
- Sheet music recognition reads metronome marks, like "Allegro (♩ = 132)": the word and the number with OCR, the note (whole to sixteenth, dotted or not) from the picture, since the symbol detector doesn't find notes above the staves. The MIDI then plays at that tempo. A line of words close above the music is no longer taken for a title.
- Sheet music recognition reads every verse of lyrics, not only the first: syllables under a note are verses top to bottom, and a note held in one verse keeps its place in the others (an empty `with lyrics ""`).
- Sheet music recognition reads the number over a rest of several measures, with OCR, so `with multi measure rest N times` comes out with its N instead of 1 and a comment to check it. A number read with doubt is listed with the places to check.
- Sheet music recognition reads the printed words: the title, the subtitles at the sides, instrument titles, tempo marks, the first verse of lyrics and words by the notes, with [Tesseract](https://github.com/tesseract-ocr/tesseract) in WebAssembly, which `npm run omr:fetch-models` now also downloads (~6 MB). A word read with doubt is listed with the places to check. `setupOmrModels({ text: false })` and `msq omr --no-text` skip it. Without the Tesseract files, words are not read, with no error.
- `serializeSinglePage`, `serializeMultiplePages` and `PAGE_DELIMITER` in the API: a parsed page, or a whole document, written back as MSQ.
- The serializer suite also runs every visual test, all of them as one document, a long hand-written score, and page schemas written by hand: 413 tests instead of 227.
- Serializer fixes: spans that leave their measure, slurs with points of their own, glissandos, similes of beats, voltas, settings made `for each line`, a key changed in the middle of a line, accidentals in chords, ghost notes, notes on another stave, rests, pedals, parentheses, tempo symbols and comments.
- The serializer is split into one function per file, under `src/language/serializer/`.
- Serializer fix: a new key at the start of a line, while a key `for each line` is in force, no longer comes back as an extra empty measure. A `with measure rest` next to a time or key signature is written where the parser takes it.
- Sheet music recognition docs: [what it reads and how](https://musemantiq.com/docs/omr/overview), and [how well it reads](https://musemantiq.com/docs/omr/accuracy), measured. The advice for photos changes: a phone photo reads better without `preprocess` (7.6 % of notes to correct against 10.6 %); straighten a crooked scan instead (27.5 % → 12.1 %).
- Sheet music recognition can run without WebAssembly: `setupOmrModels({ runtime: 'purejs' })` runs the networks with an ONNX interpreter written in plain JavaScript (`src/omr/purejs`). It reads the same music, about 20 times slower. `npm run omr:compare-inference` compares it with ONNX Runtime.
- MIDI fix: when a hairpin starts while another is still open in the same voice (two that overlap, or a simile of a beat that repeats where one starts), the open one ends there. Before, its notes kept no velocity and did not sound, and a hairpin's end with nothing open stopped the MIDI with an error.
- Sheet music recognition is measured: `npm run omr:benchmark` reads three photos of a printed page and 24 pages MSQ drew (clean, and as a scanner might give them) and reports how many notes a person would have to correct. A note read below octave 1 or above octave 9 is now moved into the range MSQ writes, with a comment, instead of making MSQ that doesn't parse.
- Sheet music recognition in the API, the worker and the CLI: `setupOmrModels`, `translateImageToMsq` and `translateImagesToMsqPages` in `#msq/api.js`; the worker messages `omr.setup`, `omr.translate`, `omr.translate.pages` and `omr.cancel`, with progress; `msq omr` for picture files, a MSQ file a page; PDFs in the browser, with pdf.js. The apps serve the models at `/omr-model/`. New docs section: [Sheet Music Recognition](https://musemantiq.com/docs/omr/setup).
- Sheet music recognition reads a whole page: the evidence model and the decoder (meter, rhythm, accidentals, voices, ties and slurs) are ported too, so an image of printed music becomes MSQ from start to end. Checked on three pages against MusicOCR, byte for byte; the decoder alone is checked without the models.
- Sheet music recognition, what is on a page: the symbol detector and the front end that finds staves, systems and bars, ported from MusicOCR one function a file, and checked against MusicOCR's own output on three pages, byte for byte. `npm run omr:fetch-models` now also downloads ONNX Runtime Web, which runs the models in Node.js and the browser alike.
- Sheet music recognition, the pictures it reads: PNG and JPEG decoded in plain JavaScript, the same in Node.js and the browser, turned upright by their EXIF orientation; PDF pages drawn with pdf.js; a crooked or sideways page straightened, and uneven light evened out.
- Sheet music recognition, first part: a reading of a page (what recognition found on it) is turned into MSQ, with a comment at the top listing the places to check. Not yet in the API; tested by a fourth suite, `npm run test:omr:all`, which is now part of `npm run test:all`.

### [](https://musemantiq.com/docs/reference/changelog#2026-09-24)2026-09-24

- The documentation site and the landing page, as a third app beside the browser example and the dev tools: `npm run docs` at **[https://127.0.0.1:8890**](https://127.0.0.1:8890**).
- `npm run docs:art`, which engraves the two pieces of artwork on the landing page from MSQ.

### [](https://musemantiq.com/docs/reference/changelog#2026-09-19)2026-09-19

- The parse-only half of the API moves to `src/language/api.js`. It is re-exported from `src/api.js`, so nothing that imports from there changes.
- `src/language` is served to the page as a tree of its own, `js/msq/language/`, beside `js/msq/web-components/` and `js/msq/worker/`, so the editor can parse on the main thread without loading the drawer, the fonts and the MIDI engine.
- **Breaking** for pages with their own import map: the `#msq/` specifier is now `#msq/web-components/`, `#msq/language/` is new, and `#msq-worker/` is gone.
- The worker answers a new `glyph.trace` message, which the font viewer uses instead of loading the font a second time.
- The editor cuts, copies and pastes a whole line with Cmd/Ctrl+X, C and V when nothing is selected.

### [](https://musemantiq.com/docs/reference/changelog#2026-09-18)2026-09-18

- **Breaking:** the **Petaluma** and **MuseJazz** music-js tables are removed, so a document that says `music font is petaluma` now gets an error saying `petaluma` is not recognizable. The `.otf` files stay, and the font generator is how a table would come back.
- The repository is restructured: `tools/` (it was `src/tools`), `test/` for the three suites, and `web-components/` for the `msq-*` elements, which are copied into each app.
- New dev tools: the MusicXML tool, the music font generator and the sound font generator. The font viewer covers all three font families, and the test viewer can write, edit and delete tests.
- The `msq-editor` gets a settings view: autocomplete, highlighting, the colour of the played note, the colour of the reference box, and the sound font.
- Twenty-six new visual tests for chords, for Bravura and Leland alike, and the coverage thresholds raised to match.
- Fixes: a `.DS_Store` in a test folder was read as a test, and a failure in the first font's visual tests stopped the second font's from running.

### [](https://musemantiq.com/docs/reference/changelog#2026-09-13)2026-09-13

- The serializer: `serialize` writes a parsed page back as MSQ text, with one spelling for each command, and the serializer test suite round-trips it.

### [](https://musemantiq.com/docs/reference/changelog#2026-09-09-to-2026-09-12)2026-09-09 to 2026-09-12

- The CLI, `npm run cli-app`.
- The SMuFL to music-js font generator and the Magenta sound font builder, ported to Node.
- The editor's font autocomplete comes from the fonts that are actually registered.
- The font viewer.

### [](https://musemantiq.com/docs/reference/changelog#2026-08-22-to-2026-09-08)2026-08-22 to 2026-09-08

- The web components as native customized built-in elements: `msq-font-loader`, `msq-svg`, `msq-midi`, `msq-svg-midi` and `msq-editor`, all talking to the engine in a worker.
- The MIDI player, ported from html-midi-player.
- The browser example loses its EHTML and e-ui dependencies.
- **2026-08-25:** the project is renamed from **Repertoire** to **MuSemantiQ**, the license and its credit lines with it.

### [](https://musemantiq.com/docs/reference/changelog#2026-07-04)2026-07-04

- A server for the browser example, on nodes.

### [](https://musemantiq.com/docs/reference/changelog#2025-11-01-to-2025-12-21)2025-11-01 to 2025-12-21

- The high-level API: `src/api.js` for one page, then for multiple pages.
- The audio tests.
- All fonts are loaded from a config before anything is parsed or drawn.
- Native import maps, `@tonejs/midi` vendored, and the `jsonschema` dependency removed.

### [](https://musemantiq.com/docs/reference/changelog#2025-10-26-to-2025-10-31)2025-10-26 to 2025-10-31

- The first commit.
- The GPL replaced with the Credited Source License (CSL) v1.0.
- The visual tests.

Read next: [What MuSemantiQ is](https://musemantiq.com/docs/getting-started/what-it-is)
