# Plan: Sheet music (image/photo/PDF) → MSQ — revised

> This revision is the original plan with the review fixes built in.
> Changes from the original are marked **[new]** or **[changed]**.

## 0. Goal

A new `src/omr/` module tree. It takes an image, photo or PDF of **printed** sheet music and returns
MSQ text, so that existing scores can be digitized quickly instead of being retyped by hand.

- **In scope:** musical content — pitches, rhythm, structure, spans and marks.
- **Out of scope:** visual styling.
- **Out of scope:** handwriting. copista is built for printed music only.

**[new] Success is measured, not assumed:**
- The end-to-end metric is OMR-NED, a note-level edit distance between the produced MSQ and the
  ground truth. It is reported per fixture set (§7).
- Targets for v1:
  - Rendered pages: ≤ 5 % note error.
  - Real scans: ≤ 15 % note error (copista-2m publishes 14.5 %).
  - Every output parses, and `isPageSchemaValid` returns true for 100 % of inputs.
- The product metric is "minutes of manual correction per page". It is measured by hand on 5
  pages at M6 and again at M9.

```
image/photo/PDF ──► grayscale bitmap ──► [1] recognition ──► reading JSON
                                                                 │
MSQ text ◄── serialize() ◄── pageSchema ◄── [2] mapper ◄─────────┘   [3]
```

Hard constraints (unchanged):
- Plain ES modules: **no build, no bundlers, no transpilers**; import maps only.
- Code style identical to the rest of `src/`:
  - One function per file, with the file named after the function and a default export.
  - `'use strict'`, and `#msq/…` bare-specifier imports with `.js`.
  - Prose/JSDoc headers.
  - neostandard formatting: spaces inside brackets, no semicolons.

## 1. Base project

**copista / copisteria (KobiMusic)** is the base. Its code and weights are both Apache-2.0.

**What it is:**
- A symbol detector with 270 classes.
- Geometry code that finds staves, systems and bars.
- A 2M-param "evidence model" that corrects readings in the context of the whole page.
- A deterministic reader that decodes the meter, runs a per-voice rhythm Viterbi and propagates
  accidentals.

**Weights (all on Hugging Face):**
- `kobimusic/copista-2m`: about 8 MB.
- `kobimusic/copista-28m`: about 115 MB.
- `evidence-2m.pt`.
- An ONNX mirror at `pauldubois98/musicocr-models`. **[new]** Its license must be confirmed
  separately before it is used (see §5).

**Reference port:** `pauldubois98/OpticalMusicRecognition` (MIT, JS).
- **[changed]** Because it is MIT, we **adapt** its modules with attribution in `NOTICE`, instead
  of doing a clean-room rewrite. Each adapted module is restyled to MSQ conventions: no Vite, one
  function per file.
- Its claimed parity with Python is verified on our fixtures before we use it as a reference to
  test against (M2).

### 1.1 [new] Search for alternatives with a JS port (Dec 2026)

**Result: copista is still the best base.** No project runs OMR inference in hand-written JS. Every
browser OMR runs ONNX models through onnxruntime-web, so a pure-JS forward pass (runtime A) would be
new work in every case.

| Candidate | JS port? | Weights / license | Output | Verdict |
|---|---|---|---|---|
| **MusicOCR** (`pauldubois98/OpticalMusicRecognition`), a copisteria port | Yes: the full pipeline in JS (front end, evidence, writer); networks via onnxruntime-web in a Worker | copista, Apache-2.0; app MIT; Verovio LGPL (not needed by us) | MusicXML; intermediate shape undocumented | **Use.** Claims byte-for-byte parity with the Python original. On phone photos it reports 97.9 pitch F1 and 94.7 pitch+rhythm F1 (copista-2m) |
| Sheet to Sound (pianomode.com), an oemer port | Yes, closed site, no repo | oemer MIT; ~127 MB; weights license unstated | MusicXML/MIDI | No. oemer scores 36.7 pitch F1 and 1.3 pitch+rhythm F1 in MusicOCR's own comparison |
| homr-web (used by `romanzdk/zahraj-mi`) | Yes, onnxruntime-web | **AGPL-3.0**; 100–160 MB | MusicXML | No: the license |
| NoteLens (`mendicelliangelo/NoteLens`) | Pure JS, classical (no ML) | license unstated; 0 stars, 4 commits | MusicXML/MIDI | No: unproven; polyphony unclear |
| Luckolite Score-OMR | No (Java decoder + Python) | Apache-2.0 | JSON/MusicXML | Fallback only |

**What this changes in the plan:**
- M4–M5 become "adapt MusicOCR's JS modules", not "port copisteria from Python". This is the
  largest time saving in the plan.
- **Tap point:** take the reading **just before MusicOCR's MusicXML writer** (after the meter,
  rhythm Viterbi and accidental decoding). Its intermediate data is not documented, so M1 must
  read the code and write that shape down as `readingShape.md`. The fallback is to parse its
  MusicXML output, which loses geometry and confidence and is worse for §2.5.
- Drop Verovio (LGPL) and Vite. Keep only onnxruntime-web (MIT) for runtime B.
- Its app-specific "fingering filter" (it drops tuplet numbers that were misread as fingerings)
  improved pitch+rhythm F1 from 84.0 to 94.7. Keep it.
- Pure-JS inference (runtime A, M8) is still the only part nobody has built. Treat it as
  optional; the gate in §2.1 still applies.

Rejected alternatives: Polyphonic-TrOMR, gregology, Luckolite (fallback), homr/homr-web/Audiveris
(AGPL), oemer and its ports (weak accuracy), NoteLens (unproven), and VLMs.

## 2. Architecture of `src/omr/`

Import-map entries **[changed — all four places]**:
- `package.json` `imports`: `"#msq/omr/*": "./src/omr/*"`.
- `browser.importmap`: `"#msq/omr/": "/js/msq/omr/"`.
- `worker.importmap`: already covered by `"#msq"`. Check that `copy-msq-into-apps.js` and
  `create-msq-worker.js` pick up `src/omr/**/*.js`.
- `eslint.config.js`: ignore `src/omr/lib/**` and `src/omr/model/**`.

```
src/omr/
  api.js
  translateImageToMsq.js          // bitmap → { msqText, reading, pageSchema, diagnostics }
  translateImagesToMsqPages.js    // multi-page; threads state across pages
  setupOmrModels.js               // [new] loads models from a modelConfig (paths in Node, URLs in browser)
  node/
    translateFilesToMsqPageFiles.js // [new] Node only: one .msq file per page (+ optional all-pages file)
  input/
    decodeImageToGrayscale.js     // dispatch browser (canvas) / Node
    decodePngToGrayscale.js       // node:zlib; palette/16-bit/alpha/interlace or clear error [new]
    decodeJpegToGrayscale.js      // vendored jpeg-js; applies EXIF orientation [new]
    renderPdfPagesToGrayscale.js  // vendored pdf.js (browser)
  vision/
    correctPageOrientation.js     // [new] deskew + 90°/180° rotation
    flattenIllumination.js        // [new] adaptive background normalization for photos
    estimateStaffSpace.js
    resizeSoStaffSpaceIs.js       // Lanczos → staff-space 10.6 px
  detector/
    runDetector.js                // shared interface
    onnx/                         // runtime B — built FIRST
    purejs/                       // runtime A — later track (M8)
  frontEnd/                       // box merging, staves, systems, bars, staff groups (braces/brackets) [changed]
  evidence/
    runEvidenceModel.js
    applyEvidenceToReadings.js
  reader/
    decodeMeter.js
    decodeRhythm.js
    applyAccidentals.js
    decodeTiesTupletsOnsets.js
  reading/
    createReading.js              // documented, versioned shape ("readingVersion": 1) [new]
    readingShape.md               // [new] the contract between recognition and mapper
  pageSchema/
    buildPageSchemaFromReading.js
    calculateNoteParamsFromStaffPosition.js
    calculateVoiceParams.js
    calculateStemDirections.js    // [new]
    calculateBeamGroups.js        // [new]
    calculateInstrumentLines.js   // [new] staff groups → instrument lines
    repairInconsistentMeasures.js // [new] see §2.4
    collectLowConfidenceComments.js // [new] see §2.5
  model/                          // NOT in git — npm run omr:fetch-models
    loadModelArtifact.js
  lib/                            // vendored: jpeg-js, pdf.js, onnxruntime-web (+ .wasm)
```

### 2.1 Step 1 — recognition
- Preprocessing, geometry and decoding are plain JS.
- **[changed] Two runtimes, built in sequence:**
  1. **B. ONNX first.** onnxruntime-web is vendored and loads the original `.onnx` files. This is
     the fastest route to a working pipeline.
  2. **A. Pure-JS forward pass** comes afterwards, on a separate track. It removes the
     onnxruntime dependency once it reaches the same results.
- `scripts/omr-compare-inference.js` compares the two runtimes when A lands.
- **Gate before writing A:** list the op set the detector actually uses (from the ONNX graph). Then
  estimate pure-JS latency for one A4 page at 300 dpi. If it is over the budget in §3, A becomes 2m-only.

### 2.2 Step 2 — reading JSON → pageSchema
Same mappings as before:
- Staff position, clef and accidentals → pitch.
- Onsets and durations → `unitDuration` / `numberOfDots`.
- Bars → `measuresParams`.
- Per-bar clef, key and meter, including `clefBefore` and `keySignatureBefore`.
- Spans → shared `key` stamps.
- Symbols → articulation, tremolo, arpeggio, parentheses and grace notes.

**[new] Fields MSQ needs that the reading may not supply.** Each has a rule:

| MSQ need | Rule |
|---|---|
| Stem direction | from the detector's stem attribute; otherwise derived from staff position and voice |
| Beam groups | from detected beams; otherwise the default beaming for the meter |
| Line/system breaks | **keep the source layout** (one MSQ line per detected system), so the output lines up with the paper when you correct it |
| Instruments / staves per instrument | braces and brackets → `calculateInstrumentLines`; unnamed instruments get numbered titles |
| Pick-up (anacrusis) bar | a short first bar is kept as an incomplete measure and is not padded |

**[new] Coverage is checked, not promised.** In M1, `copista-meta.json`'s 270 classes are listed
against the pageSchema constructs in a table, `reading/classCoverage.md`. Only constructs the
classes produce get mapped.

**[changed] Symbol-based elements versus text-based elements:**
- **Symbol-based**, so always available: notes, chords, rests, grace notes, accidentals, clefs,
  key and time signatures, barlines, repeats, voltas, coda and segno, ties, slurs, tuplets,
  articulations, symbol dynamics (`p`, `f`, hairpins), and whatever else the coverage table confirms.
- **Text-based**, so available only when `textBlocks` (OCR boxes) are passed in: tempo words,
  text dynamics, lyrics, titles and instrument names.

### 2.3 Step 3 — serialize
Call `serialize(pageSchema, customStyles, {}, comments)` from
`src/language/serializer/serialize.js`, with default styles. Every output goes through
`isPageSchemaValid` and is parsed back in tests.

### 2.4 [new] Never fail, repair locally
The mapper **never throws** on a reading. It always produces a valid schema:
- A bar whose duration does not match the meter is padded with rests, or its last unit is trimmed.
- An unmatched tie or slur end is dropped.
- A voice whose onsets clash is split into a new voice.

Every repair is recorded in `diagnostics.repairs` and also produces an MSQ comment.

### 2.5 [new] Confidence shows up in the MSQ
Low-confidence units get a comment through the existing `comments` argument of `serialize`, for
example `// omr? pitch uncertain (0.42)`. The confidence comes from the detector and evidence
log-probabilities. Corrections can then be done in any editor, not only a future UI. The
threshold is set in `options.confidenceCommentThreshold` (default 0.6; `0` turns it off). The
full per-element confidence is also returned in `diagnostics`.

## 3. Input handling
- **PNG/JPEG:** the browser uses `createImageBitmap` and a canvas. Node uses the `node:zlib` PNG
  decoder and vendored jpeg-js. **[new]** EXIF orientation is applied. PNG variants that aren't
  supported get a clear error.
- **PDF:** pdf.js in the browser. Node accepts page images that are already rendered (open point 1).
- **[changed] Photos:**
  - `correctPageOrientation` (deskew and rotation) and `flattenIllumination` run before scale
    normalization.
  - Perspective/curvature dewarp is still out of scope (later: DocAligner).
  - Photos are a **best-effort** input: they are measured but not gated in v1.
- **Text:** the `textBlocks` input keeps copisteria's `texts.json` shape. Music reading works without it.
- **[new] Performance budgets** (A4 page, 300 dpi, mid-range laptop):

  | Runtime | Model | Target |
  |---|---|---|
  | ONNX / wasm | 2m | ≤ 5 s / page |
  | ONNX / wasm | 28m | ≤ 20 s / page |
  | Pure JS | 2m | ≤ 15 s / page |

  Memory must stay at or under 1 GB in the browser. Large pages are run in tiles. The browser
  defaults to the 2m model.

## 4. Multi-page
`translateImagesToMsqPages` carries the following from page to page:
- Clef, key and meter.
- **[new]** The instrument/staff mapping, so the same instrument keeps the same line and title.
- **[new]** Open ties and slurs that cross the page break.

Pages are joined with `====next page====`.

## 5. Weights — downloaded by script, never committed
`scripts/omr-fetch-models.js` (Node ≥ 22, `fetch` only):
- Downloads into `src/omr/model/`, which is **gitignored**.
  - `onnx/` holds the exports and `copista-meta.json`.
  - `purejs/` is converted locally by `tools/omr/convert-onnx-weights.js` (from M8 on).
- Accepts `--detector 2m|28m|both`. Downloads are idempotent and resumable, print their sizes,
  and include the Apache-2.0 `NOTICE` file.
- **[changed]** Each file is pinned by **both a Hugging Face revision (commit hash) and a SHA-256**.
  `manifest.json` records the model name, version and revision. `diagnostics.models` reports them
  back, so results can be reproduced.
- **[new]** If the license of the third-party ONNX mirror can't be confirmed: export ONNX
  ourselves, as a one-off in the optional Python parity path. Commit only the checksums and
  host the file on our own HF repo.
- npm scripts: `omr:fetch-models` and `omr:setup`. The README and dev-docs list it as a required
  setup step.
- `.gitignore` gets `src/omr/model/*` and `!src/omr/model/.gitinfo`, following the sound-bank
  pattern.
- **[new]** `scripts/setup-symlinks.js` links `src/omr/model` into
  `browser-app/web-app/static/omr-model` and the dev-tools/docs equivalents, the same way fonts
  are linked. `.gitignore` gets those paths too.

## 6. API surface & integration
1. **Native API**, in `src/omr/api.js`, re-exported from `src/api.js`:
   - `setupOmrModels (modelConfig)` **[new]**. Node uses local paths by default. The browser
     requires URLs, just like `setupFonts(fontConfig)`.
   - `translateImageToMsq (bitmapOrFile, options)` returns
     `{ msqText, reading, pageSchema, diagnostics }`.
   - `translateImagesToMsqPages (bitmapsOrFile, options)`.
   - `decodeImageToGrayscale`, `readBitmapFromImage`.
   - **[new]** `options.onProgress(stage, fraction)` and `options.signal` (`AbortSignal`).
   - **[new] Node only: write one file per page.**
     - Call shape: `translateFilesToMsqPageFiles ({ inputPaths, outputDir, baseName, options })`
       → `{ pageFiles: [ { pageNumber, msqPath, diagnosticsPath? } ], allPagesPath? }`.
     - Input: a list of images, or the page images of one PDF, in page order.
     - It writes `<outputDir>/<baseName>-page-<NN>.msq` for every page, zero-padded so the files
       sort correctly. Running it again overwrites only those files.
     - Optional: `options.writeDiagnostics` writes `<baseName>-page-<NN>.omr.json` next to each
       page (reading, confidence, repairs). `options.writeAllPages` also writes
       `<baseName>.msq`, joined with `====next page====` through `serializeMultiplePages` (§7.1).
     - State still flows from page to page as in §4, because it calls `translateImagesToMsqPages`
       internally and only adds the writing step.
     - It lives in `src/omr/node/translateFilesToMsqPageFiles.js` and uses `node:fs/promises`.
       It is exported from `src/omr/api.js` under a Node-only name and is **not imported by
       `src/worker.js`**, so the browser copy never loads `node:` modules. unison-app (Electron
       or desktop side), the CLI (§6.3) and batch scripts all use this one function.
2. **[changed] Worker**, in `src/worker.js`, using the `{ id, status }` protocol:
   - `omr.setup` gets `{ modelConfig }`. It mirrors `fonts.setup`, and the models load once.
   - `omr.translate` and `omr.translate.pages`. Bitmaps arrive as **transferable** `ArrayBuffer`s.
   - New statuses: `status: 'progress'` (`{ stage, fraction }`) and an `omr.cancel` event.
   - The docs advise running OMR in a **separate worker instance** from rendering, so a
     multi-second inference doesn't block `svg.generate`.
   - `.wasm` and model files are not copied by `copy-msq-into-apps.js`. They are served from
     the symlinked `omr-model/` and from `js/msq/omr/lib/*.wasm`. The copy script's allowlist
     is extended to include `.wasm`.
3. **[new — moved into this milestone] CLI** (a thin wrapper over `translateFilesToMsqPageFiles`):
   - `cli-app`: `msq omr <image|pdf-pages…> [-o out.msq] [--model 2m|28m]`.
   - It's cheap once `api.js` exists, and it's the main way to try the pipeline by hand.
   - The web component comes later.

## 7. Testing & benchmarks
- Fixtures live in `test/omr-tests/`, run by `scripts/omr-tests.js` with `--only=` (same style
  as `serializer-tests.js`).
  - **Unit** (no weights needed): pitch tables per clef; duration → `unitDuration`/dots;
    accidental carry; bar grouping; voice splitting; stems; beams; instrument lines;
    **repairs (§2.4)**; **confidence comments (§2.5)**.
  - **Mapper golden** (no weights needed) **[new]**: committed `reading.json` fixtures, taken from
    upstream or the MIT port, → expected `.msq`. Checks `isPageSchemaValid` and that the MSQ
    parses back equal.
  - **End-to-end** (weights needed): these are **skipped with a notice when
    `src/omr/model/manifest.json` is absent**, so a fresh clone or CI still passes. **[new]**
- **[new] Generated ground truth.** The engine already renders MSQ → SVG.
  `scripts/omr-generate-fixtures.js` rasterizes the existing `test/visual-tests` and serializer
  fixtures in dev-tools (in the browser, because Node has no canvas). That gives exact
  (image, MSQ) pairs. Optional variants add noise, blur, ±3° rotation and JPEG artifacts to
  simulate scans.
- **[new] Real-scan set.** 10–20 public-domain IMSLP pages with hand-checked MSQ, plus 3 phone
  photos (reported, not gated).
- **[new]** `scripts/omr-benchmark.js` reports OMR-NED per set, timings per stage, peak memory and
  repair counts. This is the data behind the §0 targets and the runtime decision.
- `scripts/omr-compare-inference.js` checks that A and B agree (max abs diff ≤ 1e-4) (from M8).
- **[changed] Repo plumbing:**
  - npm `test:omr:all`, added to `test:all`.
  - `.nycrc.json` excludes `src/omr/lib/**`, `src/omr/model/**`, and the runtime adapters that
    only run with weights.
  - `coverage:check` thresholds still pass on a clone with no weights.

## 7.1 [new] Serializer hardening (do this first, before the mapper)

OMR is the first producer of page schemas **that the parser didn't write**, so the serializer becomes
the weakest link. Today `scripts/serializer-tests.js` covers 227 small single-page fixtures, each
built from a parser-produced schema. The 180 visual-test scores per font in `test/visual-tests/*/msq/`
are never run through the serializer.

1. **Copy the visual tests into the serializer tests. No new runner and no new command:** everything
   runs with the existing `npm run test:serializer:all`, and `--only=` works as before.
   - A serializer test is 4 input JSONs (`page-schema`, `custom-styles`, `midi-settings`,
     `comments`) plus `msq/expected/<name>.txt`. "Copying" a visual test means parsing its `.msq`
     **once** and writing those 5 files under the same name with a `visual-` prefix, e.g.
     `visual-score-two-part-invention`.
   - The copy is done by a one-off helper, `scripts/copy-visual-tests-into-serializer-tests.js`.
     It is re-run only when visual tests are added. The fixtures it writes are committed, so the
     test run itself never reads `test/visual-tests/`.
   - The bravura and leland folders hold the same MSQ, so it copies from one font only.
   - `msq/expected` is the serializer's first output, **reviewed by eye once**. From then on the
     runner's existing two checks do the work: the text matches exactly, and parsing it back gives
     the same 4 inputs.
   - Any visual test that fails becomes a serializer bug to fix, or is listed as a known gap.
2. **Multi-page tests.** The runner compares only page `[0]` today (`parsed[field][0]`). The
   change is small: store each input JSON as an **array of pages**, serialize every page, join
   them with `====next page====`, and compare all pages. Visual tests that already contain
   `====next page====` are copied whole.
3. **One very big test in the same suite.** `visual-all-in-one` is all copied visual tests joined
   with `====next page====` into a single serializer test, written by the same copy helper. It
   catches state leaking between pages and long chains of `new line`, and it gives a timing
   baseline.
4. **A hand-written big score** (`test/serializer-tests/msq/expected/big-multi-line-score.txt`)
   that targets what OMR will produce and the corpus covers thinly:
   - 20+ `new line` breaks.
   - A two-stave brace, with a key or clef change right at a line start.
   - Ties and slurs **crossing a `new line` and a page break**.
   - Voltas and a repeat across lines, and tuplets.
   - Cross-stave notes, grace notes, and a pick-up bar.
   - Per-line `for each line` settings, plus comments between units (as §2.5 will emit).
5. **Inputs the parser never produces.** For example: missing stem direction, missing
   `isLastMeasureOnPageLine`, empty voices, an incomplete last bar, unordered span keys.
   - Write fixtures in `test/serializer-tests/page-schema/expected/schema-only-*.json` with no
     original MSQ.
   - Decide per case whether the serializer **fills a default** or `validatePageSchema` rejects
     it. Write the decision down in `serialize.js`'s header, because the mapper (§2.2) depends on it.
6. **Multi-page and public API gaps found in the code:**
   - `serialize` has **no multi-page counterpart**.
   - `====next page====` is defined only in `scripts/visual-tests.js`.
   - `serialize` isn't exported from `src/api.js`.

   Add `src/language/serializer/serializeMultiplePages.js`, plus a shared `PAGE_DELIMITER`
   constant in `src/language/`, used by both test runners and by `translateImagesToMsqPages`.
   Export `serializePage` / `serializeMultiplePages` from `src/api.js`. The multi-page runner
   (item 2) calls `serializeMultiplePages` directly.

## 7.2 [new] Documentation: docs and dev-docs

Follow the existing structure: markdown pages in `docs/web-app/static/md/<section>/<page>.md`,
listed in `docs/web-app/static/js/docs/sitemap.js` (order matters there), and one HTML page per
`src/` area in `dev-docs/`. Follow the house style in `docs/STYLE.md`.

**Docs**: a new `omr` section in `sitemap.js`, titled "Sheet Music Recognition", placed after the API
and worker sections. It needs a sidebar icon at `/images/sidebar/omr.svg`. Pages:
- `omr/overview.md`
  - What it does and what it doesn't: printed music only, no styling, best-effort photos.
  - Supported inputs.
  - A mermaid pipeline diagram in the same style as `api/overview.md`.
  - What "confidence comments" in the output mean, and how to fix them by hand.
- `omr/setup.md`
  - `npm run omr:fetch-models`, the 2m vs 28m models and their sizes.
  - `setupOmrModels(modelConfig)`: file paths in Node, URLs in the browser, mirroring the font
    config docs.
  - Licenses and NOTICE.
- `omr/api.md`
  - `translateImageToMsq`, `translateImagesToMsqPages`, and the Node-only
    `translateFilesToMsqPageFiles` (output file naming, `writeDiagnostics`, `writeAllPages`).
  - Options, the return shapes, and `diagnostics`.
- `omr/worker.md`
  - The `omr.setup`, `omr.translate`, `omr.translate.pages` and `omr.cancel` events, with progress
    messages and transferable bitmaps.
  - Why to use a separate worker instance.
  - A link from `worker/overview.md`.
- `omr/accuracy.md`
  - Benchmark tables from M7, known weak spots (unmarked triplets, small notation, photos), and
    how to report a bad page.
- Also update:
  - `api/overview.md`: a short OMR paragraph plus a link.
  - `getting-started/where-to-go-next.md`.
  - `examples/cli.md`: the `msq omr` command.
  - `testing/the-suites.md`: the OMR tests and the copied visual tests in the serializer suite.
  - `reference/changelog.md`.

**Dev-docs**: a new `dev-docs/omr.html`, "src/omr: the picture becomes a page". It copies the layout,
CSS variables and theme toggle from `dev-docs/midi.html`. Sections:
- The module tree and the job of each folder.
- The **reading JSON shape** (from `readingShape.md`) and the class-coverage table.
- How the mapper fills each pageSchema field, including the stem, beam, line and instrument rules.
- The repair rules and how confidence becomes comments.
- The two runtimes and their shared interface.
- How weights are fetched, pinned and served (symlinks, `.wasm`).
- How to add a fixture and run the parity, benchmark and comparison scripts.

Also extend `dev-docs/language.html` with a short serializer section: `serializeMultiplePages`,
the shared page delimiter, and the schema-only rules from §7.1 item 5.

Docs are part of each milestone's "done when", not only M9. Each milestone updates the pages it
touches.

## 8. Milestones [changed — vertical slice first]

| # | Milestone | Contents | Done when |
|---|-----------|----------|-----------|
| M1 | Scaffold + contract | dirs, all import-map/eslint/nyc/.gitignore entries, `omr:fetch-models` (ONNX only, pinned revision+SHA), `readingShape.md`, `classCoverage.md`, reference `reading.json` fixtures from upstream | `npm run omr:fetch-models` works; coverage table reviewed |
| M1.5 | **Serializer hardening** (§7.1) | copy visual tests into `test/serializer-tests` (+ `visual-all-in-one`), multi-page runner, big hand-written score, schema-only fixtures, `serializeMultiplePages` + shared `PAGE_DELIMITER`, API export | `npm run test:serializer:all` green with all copied visual tests |
| M2 | **Mapper first** | `buildPageSchemaFromReading` + stems/beams/instrument lines/repairs/confidence comments; `translateReadingToMsq` | mapper golden tests green from committed readings, 100 % valid + parse-back |
| M3 | Input layer | PNG/JPEG (EXIF) decode, PDF (browser), orientation + illumination | decode tests green |
| M4 | Detector + front end (adapt MusicOCR) | restyle its preprocessing, ONNX detector + verifier, fingering filter, staves/systems/bars; add staff groups | front end output equals MusicOCR's on fixtures |
| M5 | Evidence + reader (adapt MusicOCR) | evidence model, meter, rhythm Viterbi, accidentals → `createReading` at the pre-MusicXML tap point | our `reading.json` equals the reference; **first image → MSQ end to end** |
| M6 | API, worker, CLI | `setupOmrModels`, `api.js`, Node `translateFilesToMsqPageFiles` (one `.msq` per page), worker events (setup/translate/progress/cancel), symlinks, `.wasm` copy, `msq omr` CLI, docs `omr/setup`, `omr/api` and `omr/worker` pages | unison-app calls the worker; a 3-page input produces 3 page files + optional all-pages file; docs pages live in the sidebar |
| M7 | Ground truth + benchmark | generated fixtures, IMSLP set, `omr-benchmark.js`; first correction-time measurement | §0 targets measured; gaps triaged |
| M8 | Pure-JS runtime (A) | op-set gate, weight converter, forward passes, `omr-compare-inference.js` | agreement ≤ 1e-4; latency vs budget known |
| M9 | Decide + docs | pick the runtime that stays, `dev-docs/omr.html` finished, `dev-docs/language.html` serializer section, docs `omr/overview` + `omr/accuracy`, README, NOTICE/licenses | runtime decision recorded with data |
| M10 | **Printed text (OCR)** | tesseract (WASM) pinned and fetched; music erased, page enlarged, words read; words placed as title/subtitles/composer, instrument titles, tempo marks, lyrics, text labels; optional reading field `texts`; mapper; benchmark text recall; docs | titles and instrument names read on drawn pages and the Rondo photos; nothing read as text that is music; every output still parses |

## 8.1 Progress

Everything is on the `feature/omr` branch, one commit per milestone.

- **M10 done: printed text, with OCR.** The user chose to bundle an OCR (option 3 of the
  text question): the detector's 270 classes have no text, so titles, tempo words, lyrics and
  instrument names were lost.
  - **Engine**: tesseract 5 through `tesseract.js-core` 6.1.2 (Apache-2.0), its SIMD + LSTM
    build only: `tesseract-core-simd-lstm.js` (125 KB, Emscripten glue) and `.wasm` (2.9 MB),
    with `eng.traineddata.gz` from tessdata_best, integer (3 MB, Apache-2.0). Not
    `tesseract.js`: its wrapper runs its own workers and needs npm; we call the core's
    `TessBaseAPI` (Init, SetImageFile, Recognize, the result iterator) directly.
    - The glue is a classic script, not a module: its text is evaluated with `new Function`,
      given Node's `require` in Node only, and handed the `.wasm` bytes, so it never fetches
      anything itself. The same code runs in Node and the browser.
    - The image goes in as a PGM file in tesseract's memory file system: no encoder.
    - Fetched by `npm run omr:fetch-models` into `src/omr/model/tesseract/`, pinned by URL,
      size and SHA-256 like ONNX Runtime; served the same way.
  - **Prototype (scratch, before any code)**: Rondo page 0 and the drawn invention page.
    - Raw page, sparse-text mode: the title and composer, plus junk from music
      ("Red," for Ped., "J" for notes); "Piano" lost against the brace.
    - **Music erased first** (stave bands and compact symbol boxes whitened, from the
      detector's layout): "Piano" read (96).
    - **Enlarged to a staff space of 30 px**: the Rondo photos are only 585×792 (staff space
      4.8 px). Enlarged, page 0 gives RONDO, (Op.36, Finale), Muzio CLEMENTI; page 2 "dim".
      "dolce" and "cresc." between the staves are still lost at that resolution. 0.3–1.8 s a
      page.
    - Filter: confidence ≥ 60 and two letters in a row still lets 2-letter fragments
      through; placement and a word list must do the rest.
  - **Pipeline**: after the evidence model, before the reading: erase music → enlarge →
    tesseract (sparse text) → words with boxes in page pixels → `placeTextOfPage` →
    `reading.texts`, an **optional field**: the reading stays version 1, and a reading
    without it has no words.
  - **Placement rules** (`src/omr/text/`), by where a word is against the layout:
    - above the first system: lines by size and alignment → `title` (largest, centred),
      `subtitle` (centred), `composer`/`leftSubtitle` (left or right);
    - left of a system's first stave, between its top and bottom: instrument title;
    - above a stave, starting within a measure: a tempo mark when it's a tempo word (or
      starts with one) on the top stave of the system; otherwise a text label above the
      nearest unit;
    - below a stave, in rows level with each other: lyrics, each syllable to the unit
      nearest its centre, `-` between syllables → `dashAfter`; other words below: text
      labels below;
    - anything else (page numbers, plate numbers, handwriting with low confidence): left
      out.
  - **Off switch**: `setupOmrModels({ text: false })` doesn't load tesseract; `text` is on
    when the files are there.
  - **Measured**: words found against words printed, on drawn pages with text (title,
    instrument titles, tempo, lyrics) and the Rondo photos (their text written down by hand).
  - **Results** (`npm run omr:benchmark`, 2m, one thread):

    | Set | Words printed | Found | Right |
    |---|---|---|---|
    | rondo (photos) | 16 | 37.5 % | 100 % |
    | generated (the invention page) | 7 | 85.7 % | 100 % |
    | generated-text (6 new pages) | 32 | 84.4 % | 96.4 % |

    - Note error rates unchanged: 7.6 % / 11.1 % / 27.5 %; generated-text 1.1 %.
    - Rondo: RONDO, (Op.36 Finale), Muzio CLEMENTI and one "dim" are read; "N°2", "dolce",
      "cresc." and most "dim." between the staves are lost at a staff space of ~5 px.
    - Cost: 0.3–2 s a page (`diagnostics.timings.text`).
  - **What the junk taught** (each rule has a case in `test/omr-tests/textCases.js`):
    a heading needs 3 letters and a confidence of 0.7; an instrument title starts with a
    capital ("fi" was one); a syllable needs a letter ("1", "A" under a notes page); a
    label is a musical line or a confident word of 4+ letters; quotes in words become ”
    (a `"` closed the MSQ comment).
  - **Tests**: `textCases.js` (no models), `hand-texts` (reading → MSQ), and a **words**
    check on the three pages when Tesseract is there (`texts/expected/`).
  - **Browser**: checked in headless Chrome through the worker (`omr.setup` with
    `/omr-model/`): title, instrument titles and lyrics read, as in Node.
  - **Multi-rest counts (after M10)**: `readMultiRestCounts` crops the area above each
    detected `multiRest` (±4 sp, 4 sp high), makes it black and white, and reads it as one
    line of digits (`readWords(image, { digits: true })`: page segmentation 7, a digit
    whitelist). Findings:
    - the detector's `multiRest` box covers the number, so erasing it for the page OCR
      erased the count: `multiRest` is no longer erased (the bar is in the stave band);
    - sparse mode on the page misses a lone digit; in a crop on gray paper Tesseract still
      read nothing for "4" (0.49 at best), and 0.97 once the crop is black and white;
    - a count under 0.8 is listed with the places to check.
    - Benchmark: `structure-measure-rests` (8) and `structure-measure-rest-forms` (4, 12,
      two staves) added to generated-text; all three counts read, also on the scans; the
      benchmark now counts a rest of N measures as N bars, so a wrong count costs every
      note after it (a "3" for "8" costs 28 %).
  - **Every verse of lyrics (after M10)**: `numberVerses` in `placeTextOfPage`. Rows of
    syllables aren't level across a page (MSQ moves a verse down from a note on, and a verse
    with a held note has a gap), so verses aren't rows: under a note with a syllable in every
    verse, they are ranked top to bottom; under one with fewer, each goes, in order, to the
    verse whose height it is nearest at the nearest full note. Also:
    - lines below the music were cut at 4 sp under the lowest stave, which cut verse 2: now
      a line is kept while it is within 4 sp of the line before it;
    - a lone word further down is a lyric when it's close under a syllable of the same note
      (the next verse there);
    - the mapper writes `relatedLyrics[verse - 1]`, an empty `with lyrics ""` for a verse
      with nothing at that note; the benchmark counts every verse (`lyric 2`, …).
    - layout-lyrics-verses: 6 of 10 words to 8 of 10; the two missing, "how" and "they",
      are drawn touching by MSQ and read as one word. Rondo words unchanged.
  - **Metronome marks (after M10)**: `readMetronomeMarks`. The detector finds nothing above
    the staves (0 of 33 detections on the test page), and OCR makes "J", "(=", "G." of the
    note or drops it with the "=". So the note is read from pixels: the line, thresholded
    at 70 % from ink to paper (at 50 % a scan's blurred stem came apart from its head), cut
    into connected shapes; each "=" (two flat shapes) is a mark; the nearest shape left of
    it with a stem and a head at its foot is the note: filled or open head, 0–2 flags, a
    dot after it; an open stemless oval is a whole. The number: the shapes right of the "=",
    up to a taller one (a bracket read as digits became a "1": "1321"), reread as digits.
    - OCR joined three marks over three measures into one line: every "=" is a mark.
    - a "(J" read at 0.87 hid the note as a sure word: sure words need two letters.
    - a line of words within 4 sp above the first stave was taken for a title (headings
      measured: 7–17 sp above); now it's placed like any line above a stave.
    - a mark and a word on separate lines over one measure are joined; the mapper writes
      `"Allegro (quarter = 132)"`, which MSQ's MIDI plays at.
    - Test page `omr-metronome-marks` (written for the benchmark in
      `benchmark/sources/`, which the renderer now reads): quarter, half, dotted quarter,
      eighth, whole, sixteenth: all six read, in their measures, clean and scanned.
  - **Not done**: languages other than English
    other than English (only `eng.traineddata` is fetched).

- **M9 done.**
  - **Runtime decision (§9 point 3), from M7 and M8:** **onnxruntime-web stays the default and
    the only runtime of the CLI, the worker and the apps.** The pure-JS runtime stays in the
    tree as an opt-in fallback (`runtime: 'purejs'`) for places where WebAssembly isn't allowed.
    - Why: same music read (0 of 271 notes differ on Rondo page 0), but 160 s a page against
      7.8 s. Only onnxruntime comes near §3's budgets.
    - It costs nothing when unused: `setupOmrModels` imports `purejs/` only when the option
      is given, so the browser never loads it otherwise.
    - Not chosen: removing it. It would give up the only way to run without WASM, and its
      7 unit cases keep it correct at no cost.
  - **Preprocessing decision (the M7 recommendation, checked and dropped):** both steps were
    measured one at a time (note error):

    | Set | none | orientation | illumination | both |
    |---|---|---|---|---|
    | rondo (photos) | **7.6 %** | 10.6 % | 7.6 % | 10.6 % |
    | generated-scan | 27.5 % | 14.9 % | 31.3 % | **12.1 %** |

    - The M7 recommendation ("straighten by default above 0.5°") doesn't hold. All three
      Rondo photos are skewed by more than 1° (−1.70°, 1.05°, −1.41°), so the rule would
      straighten them all, and page 1 goes from 13.0 % to 23.6 %.
    - Straightening a photo by one global angle helps where the photo is turned evenly (page
      0: 7.7 → 5.9 %) and hurts where it isn't. The detector already copes with 1–2°.
    - Illumination alone hurts the scans; it helps only after straightening.
    - So both stay **off by default**. The docs (API, CLI, accuracy) now advise: both for a
      crooked scan, neither for a phone photo first, orientation for a page on its side. The
      earlier docs advice ("for photos, turn both on") was wrong by the data and is corrected.
  - **Docs**:
    - `omr/overview`: what it reads and doesn't, inputs, how it works (diagram), the places
      to check;
    - `omr/accuracy`: the benchmark, the preprocessing table, the weak spots, how to report a
      page;
    - the section is now overview, setup, API, worker, accuracy; links updated;
    - `dev-docs/omr.html`: the tree, the reading, the mapper, repairs and confidence, the two
      runtimes, models and serving, tests and scripts, numbers;
    - `dev-docs/language.html`: its serializer frame names the recognizer as the producer of
      schemas the parser doesn't make; the dev docs link each other;
    - README, `src/omr/NOTICE` (purejs is our own, jpeg-js, pdf.js) and the license page.
  - **Left open, for a person:**
    - the correction-time measurement (minutes a page, by hand, on five pages);
    - the 28m detector: not downloaded or measured here
      (`npm run omr:benchmark -- --size=28m`);
    - a hand-checked IMSLP scan set (§7), to replace the generated scans as the "real scan"
      number;
    - §3's 5 s budget is missed on full pages (7.5 s); a second thread in the browser is the
      cheapest gain to try.

- **M8 done.**
  - **The op-set gate** (`tools/omr/list-onnx-ops.mjs`, which reads the protobuf itself):
    - three graphs at opset 17, 44 standard ops, no custom domain, no subgraphs;
    - the detector trunk (1.67M weights) needs only Conv (3×3 and 1×1, depthwise, stride 2,
      dilation 2), Sigmoid, Mul, Add, nearest Resize and shape plumbing;
    - the verifier (0.24M) and the evidence model (2.03M) are small transformers: MatMul, Einsum,
      LayerNormalization, Softmax, Erf, RoiAlign, GatherElements, ScatterElements and others.
  - **The cost**: the trunk is 4.24 GMAC at 512×384, so about **128 GMAC for a page** (two
    runs, at 2048×1536 and 1920×1440). That's 6.5 of the 7.8 s; the verifier and the evidence
    model take 0.4 s each.
  - **Change from §5**: no weight converter, and no `purejs/` folder of converted weights. The
    runtime reads the same `.onnx` files, so `tools/omr/convert-onnx-weights.js` isn't needed.
  - **The runtime**, `src/omr/purejs/` (one function per file):
    - a protobuf and ONNX reader;
    - `Tensor`;
    - `runOnnxGraph`, which lets each value go after its last use;
    - the 44 ops (`operators.js`);
    - `createPureJsRuntime()`, shaped like the part of onnxruntime the recognizer uses
      (`Tensor`, `InferenceSession.create`, `run`). So `openOmrModels` takes it unchanged.
    - `setupOmrModels({ runtime: 'purejs' })` selects it, in Node and in the browser; in the
      browser it then needs no `onnxruntime-web/`.
  - **Agreement** (`npm run omr:compare-inference`, Rondo page 0: every call onnxruntime made,
    given again to pure JS):
    - the largest difference is **9e-6 of each output's largest magnitude**, so they agree;
    - change from §7: the 1e-4 is relative, not absolute. The verifier's logits reach 25,
      where float32 sums taken in another order differ by 2e-4 absolute; no class decision
      changed in 1986 boxes;
    - a whole page in pure JS reads **the same music**: 0 of 271 notes and bar lines differ.
      The reading isn't byte-identical (confidences differ in their last digits), and on other
      pages a detection the detector is equally sure of either way could flip. As in M4,
      onnxruntime-node and -web already differ that way.
  - **Latency against §3's budget (pure JS, 2m, ≤ 15 s per page): not met by far.**

    | Network | onnxruntime (WASM SIMD, 1 thread) | pure JS | Ratio |
    |---|---|---|---|
    | trunk ×2 | 6.4 s | 143.5 s | 22× |
    | verifier ×2 | 0.4 s | 8.1 s | 20× |
    | evidence ×6 | 0.4 s | 8.8 s | 24× |
    | whole page | 7.8 s | **160 s** | 20× |

    Its 3×3 convolutions, blocked by four output channels, run at about 1 GMAC/s. ONNX
    Runtime's SIMD kernels run at about 20. Scalar JavaScript has no vector instructions, and
    tiling only gained a few percent past the blocking. Meeting 15 s would take 8–9 GMAC/s, out
    of reach without SIMD. Per §2.1 the runtime is already 2m-only (28m would be 14× more).
  - **Tests**: `test/omr-tests/purejsCases.js`, 7 cases, all without models:
    - varints, including negative int64;
    - Conv against a loop that follows its definition: blocked channels with a remainder,
      dilation, stride, depthwise, two groups, pointwise;
    - MatMul with a batch, Einsum, Softmax, LayerNormalization, ReduceSum and Erf;
    - the indexing ops, and Div on integers;
    - Resize and RoiAlign;
    - a graph, an ONNX file encoded by hand, and a session with int64 inputs and outputs.
  - **For M9 to decide**: keep pure JS as an opt-in fallback for places without WebAssembly,
    which costs nothing when unused, or remove it. Either way, onnxruntime stays the default.

- **M7 done.**
  - **Benchmark**: `npm run omr:benchmark` (`scripts/omr-benchmark.js`, with `--set`, `--only`,
    `--size` and `--photo`) reads every page, parses its MSQ back and compares the notes it sounds
    with the notes printed. Results go to `test/omr-tests/benchmark/results.json`
    (`results-photo.json` with `--photo`), with the machine and model pins.
  - **Metric** (`test/omr-tests/benchmark/`): `notesOfPageSchema` gives the notes as written, by
    measure. It uses the engine's own MIDI, with repeats, graces, articulations and fermatas taken
    out, and each short voice made up with a rest, because the engine starts a measure where the
    shortest voice ends. Rests (velocity 1/127) are not counted. The **note error rate** is the
    edit distance over `pitch@onset-in-measure` tokens with bar lines, divided by the printed
    tokens. The **pitch error rate** is the same over pitches alone. Durations are not compared:
    staccato and sequenced MIDIs shorten them; the rhythm is in the onsets.
  - **Ground truth**:
    - `rondo`: MusicOCR's reference MIDI (WIMA, public domain) and manifest, by measure, for the
      three test pages. They are **phone photos** of a printed copy, with pencil marks.
    - `generated`: 24 visual tests drawn by MSQ (Bravura) and rasterized in headless Chrome by
      `tools/omr/render-benchmark-pages.mjs`.
    - `generated-scan`: the same pages turned 1°, blurred 0.6 px, grainy, JPEG 0.8.
  - **Change from §7**: no IMSLP set with hand-checked MSQ. Checking 10–20 pages by hand is
    work for a person; the Rondo photos with their MIDI stand in as the real-world set.
  - **Results** (2m detector, one thread, Apple Silicon laptop):

    | Set | Pages | Notes | Note error | Pitch error | Valid / parses | s / page |
    |---|---|---|---|---|---|---|
    | rondo (photos) | 3 | 722 | **7.6 %** | 5.7 % | 3/3 | 7.5 |
    | generated | 24 | 364 | **11.1 %** | 8.8 % | 24/24 | 2.2 |
    | generated-scan | 24 | 364 | **27.5 %** | 22.8 % | 24/24 | 2.1 |
    | rondo, `--photo` | 3 | 722 | 10.6 % | 7.3 % | 3/3 | 7.8 |
    | generated, `--photo` | 24 | 364 | 11.4 % | 9.6 % | 24/24 | 2.2 |
    | generated-scan, `--photo` | 24 | 364 | **12.1 %** | 10.2 % | 24/24 | 2.4 |

  - **Against §0**:
    - Real pages ≤ 15 %: **met**, 7.6 % on the photos.
    - Rendered pages ≤ 5 %: **not met**, 11.1 %. The generated pages are feature tests, dense with
      rare notation; the gaps are listed below.
    - 100 % valid and parsing: **met**, after the fix below.
    - §3's 5 s / page: **not met** on a full page (7.5 s); small pages take about 2 s. Peak memory
      of the Node process over a whole run is about 1.1 GB.
  - **Gaps, triaged** (clean generated pages, read MSQ against the source, measure by measure):
    1. **A tilted scan**: 1° costs 16 points (27.5 % against 11.1 %), and `preprocess.orientation`
       wins them back (12.1 %). On the Rondo photos it helps one page and hurts another (13.0 →
       23.6 %), so it stays opt-in (`--photo`). Recommendation for M9: straighten by default only
       when the measured skew is above about 0.5°.
    2. **The 8va sign in Bravura is not detected** (score-broken-spans): nothing reaches the
       decoder, so the notes under it are an octave low. That's the detector.
    3. **Rare C clefs** (soprano, mezzo-soprano, baritone) are misread, and on a page of 7 staves
       one stave was lost (pitch-clefs, 43 %).
    4. **Double sharps and flats** are read as single ones; quarter tones aren't read
       (`classCoverage.md` already says "later") (pitch-accidentals, 33 %).
    5. **Accidentals stacked in dense chords** (chords-accidentals-stacking, 29 %).
    6. **64th and 128th notes** are read too long (rhythm-durations, 27 %).
    7. **Grace notes on a sparse page are read as ordinary notes** (rhythm-grace-units).
    8. Single misses: a triplet note (rhythm-tuplets), and a second voice's timing
       (structure-voices).
  - **Bugs found and fixed**:
    - **An octave MSQ can't write**: with `--photo`, Rondo page 1 was read with a note in octave −1.
      The MSQ didn't parse and the schema was invalid. `keepOctavesWritable` now moves such notes
      to octave 1 or 9, with an `octaveRange` repair and a comment.
    - **The MIDI engine crashed on Rondo page 2's MSQ**: two diminuendos overlapping in one voice.
      Hand-written MSQ does the same. `addTimeFrameToIndicateDynamic` now ends an open hairpin
      where another starts. Before, its notes got no velocity and didn't sound. That was also
      baked into the audio test connection-span-endpoints-numeric-measures, where a simile reopens
      a crescendo. Its expected MIDI lost two notes and is corrected; the new audio test is
      expression-hairpins-overlapping.
  - **Not done here: the correction-time measurement** (minutes of correction per page). It needs
    a person to correct pages with a clock running, so it's left for the user, on the five pages
    of their choice.
  - Tests: unit cases for the edit distance, notes as written (key, carried accidental, grace,
    rest, a short voice), the error rates and the octave repair: 109 OMR checks.

- **M6 done.**
  - **API** (`src/omr/api.js`):
    - `setupOmrModels(modelConfig)`: `modelDir` in Node (default `src/omr/model`), `modelUrl`
      in a browser, plus `size`, `numThreads` and `pdfjs`. It returns
      `{ models, meta, size, pdfjs }`.
    - `translateImageToMsq(picture, { omrModels, preprocess, name, confidenceCommentThreshold,
      onProgress, signal })` → `{ msqText, reading, pageSchema, comments, diagnostics }`. The
      diagnostics also carry `preprocessing` and `timings`.
    - `translateImagesToMsqPages(pictures, …)` → `{ msqText, pages }`. PDFs are expanded with
      pdf.js, and pages are joined with `serializeMultiplePages`.
    - Node only: `src/omr/node/translateFilesToMsqPageFiles.js`, as §6 specifies (zero-padded
      names, `writeDiagnostics`, `writeAllPages`).
    - `src/api.js` re-exports the three as **lazy wrappers**: recognition is about 400 modules
      that drawing never needs, so a worker that only draws doesn't load them.
  - **Worker**: `omr.setup` (models by reference, like fonts), `omr.translate`,
    `omr.translate.pages`, `omr.cancel` (by `jobId`). A job sends `status: 'progress'` messages
    and ends with `ok`, `cancelled` or `error`; `withReading` returns the readings.
  - **CLI**: `msq omr <picture…> [--out] [--name] [--all-pages] [--diagnostics] [--photo]
    [--model] [--models]`, a wrapper over the Node function. It works from any working
    directory.
  - **Serving**: `setup-symlinks.js` links `src/omr/model` into each app as `static/omr-model`,
    and the three apps' static routes serve `omr-model`. The copy scripts skip `src/omr/model`.
    pdf.js 6.5.438 is fetched and pinned like the runtime, into `src/omr/model/pdfjs`.
  - **Checked in Chrome** (headless, driven over DevTools from a scratch page in browser-app,
    removed afterwards):
    - setup takes 1.7 s;
    - a PNG page takes 7.4 s, and its MSQ is byte for byte `msq/expected`;
    - cancel works;
    - a 2-page PDF (made from two test pages, drawn at 72 dpi) takes 15 s, and both pages are
      byte for byte `msq/expected`.

    Found and fixed on the way:
    - **onnxruntime's `.mjs` files were served as bytes**, because the apps' server doesn't
      know `.mjs`. They're now saved under `.js` names, and the runtime is given the file URLs
      (`onnxRuntimeFiles`).
    - **The worker didn't see `omr.cancel` until the job ended.** The networks resolve only
      through microtasks. `readPageFromImage` now awaits a `checkpoint` between steps, which
      yields one event-loop turn when there is a signal.
    - **A `setTimeout` yield made a PDF take 174 s.** Chrome throttles timers in pages that
      aren't in view. The yield is now a `MessageChannel` message.
    - **pdf.js 6 has no `PDFDocumentProxy.destroy`.** PDFs are now closed through the loading
      task's `destroy`.
    - **Page 2's comment landed on the delimiter line.** The serializer opens each later page
      with an empty line, which comments count; later pages' comments now move down one line.
    - Headless Chrome with a fresh profile and a self-signed certificate drops random module
      loads (`ERR_CERT_VERIFIER_CHANGED`). That's only the harness, which now warms up first.
  - **Change from §6.2**: "unison-app calls the worker" isn't in this repository; the Chrome
    check above stands in for it.
  - **§4 multi-page state** isn't threaded. Printed pages restate clefs and keys at each system,
    so each page is read on its own, and ties or slurs over a page turn are cut. This is
    documented in the API docs.
  - Tests (105 checks):
    - unit cases: no models, a PDF without pdf.js, abort, the runtime file names, `msq omr`
      flags;
    - files, with models: 2 pages → named files equal to `msq/expected`; the all-pages file
      parses with no errors, and page 2's comment starts at line 2.
  - Docs: the new **Sheet Music Recognition** section (`omr/setup`, `omr/api`, `omr/worker`,
    sidebar icon), placed after Worker. Also updated: links from the API and Worker pages,
    where-to-go-next, the CLI page (`msq omr`), license, changelog, README, the suites page.

- **M5 done: first image → MSQ, end to end.**
  - Ported with the same tool:
    - `features` and `read` (the evidence model over windows of systems, and `readRevised`) into
      `src/omr/evidence`;
    - `durations`, `revise` (missed bar lines) and the decoding half of `write` into
      `src/omr/reader`.
    - That makes 95 more files.
  - **The decoder stops at the tap.**
    - Upstream's `writeTree` decodes the page and writes MusicXML in one function.
    - `src/omr/reader/decodePageTree.js` is that function up to the statement where the tap was
      (`tools/omr/musicocr-tap.patch`), adapted by hand. It drops only the MusicXML header lines,
      the `title` option and `usedIds`, and returns `{ built, drawn, plans, groups, barEnds }`.
    - The tool's new `cut` ports from `write.js` only what that part needs, so no MusicXML code
      and no `xml.js` come in.
  - New:
    - `describeDecodedPage(rd, tree, source)`: the tap dumper's conversion to plain JSON, moved
      into `src`;
    - `readPageFromImage(image, { models, meta, source, onProgress })` → `{ decoded, reading }`.
      It runs detect, drops fingerings, then `readRevised`, `decodePageTree`, `createReading`.
      `translateReadingToMsq` (M2) makes the MSQ.
  - **The reference was remade on onnxruntime-web, one thread** (`dump-musicocr-tap.mjs`), as in
    M4.
    - On onnxruntime-node, page 0 had the two swapped detections, and page 1 one confidence that
      was 1/10000 off. In the readings, that changed one symbol index and one duration
      confidence, 0.4194 → 0.4193. The MSQ didn't change.
    - With the same runtime, the port gives the decoded pages byte for byte.
  - Tests (101 checks):
    - **decoder, for each page, no models:** the reference detections, plus the evidence model's
      reading of every symbol recorded upstream (`upstream/<page>.tokens.json`, about 220 KB a
      page, with `rd.revised`), go through `build`, `decodePageTree` and `describeDecodedPage`.
      The result must equal `<page>.tap.json`. Changing one rhythm constant fails it.
    - **image to msq, for each page, needs models:** image → decoded page, which must equal the
      tap, → reading → MSQ, which must equal `msq/expected`.
    - Coverage without models: 90.0 % of lines. `evidence` (32 %) and `detector` (31 %) only run
      with the models.
  - Speed: **about 7.5 s for a 600×800 page** in Node on one thread: the detector twice, then the
    evidence model, also twice for the bar revision. That's over the §3 budget of 5 s. M7
    measures it properly: threads, the browser, and what runs twice.
  - Photo preprocessing (M3's orientation and illumination) isn't in `readPageFromImage`. Clean
    scans read best untouched. The API (M6) applies it as an option.

- **M4 done.**
  - **Ported, not rewritten.** `tools/omr/port-musicocr.mjs` takes MusicOCR's `py`, `vocab`,
    `taxonomy`, `image`, `runtime`, `detect`, `fingerings`, `ink`, `links`, `staves` and `front`
    modules apart with espree and eslint-scope.
    - It writes one file per top-level declaration (157 of them) into `src/omr/common`,
      `vocabulary`, `detector` and `frontEnd`, with constants in `constants/`.
    - It rewrites the imports as `#msq/omr/…` and keeps upstream's comments as the headers.
    - It renames the 9 names that would clash within a folder; each file names its upstream name.
    - It formats the result with eslint.
    - Behaviour is unchanged, and it can be run again when the upstream pin moves. It refuses to
      overwrite a file it didn't write.
    - `src/omr/NOTICE` and `LICENSE-copisteria-Apache-2.0.txt` carry the attribution.
  - `links` (which staves a bar line joins) moved here from M5, because the front end uses it.
  - New:
    - `openOmrModels({ ort, readModelFile, size })`: the networks with any ONNX Runtime; bytes in,
      so the same code works in Node and the browser;
    - `readPageLayout(image, { models, meta })`: detect, drop fingerings, then `build`;
    - Node only, in `src/omr/node/`: `importOnnxRuntimeFromDisk`, `openOmrModelsFromDisk`.
  - **Change from §2/§5: onnxruntime-web is fetched, not vendored.**
    - The `.wasm` is 14 MB, so `omr:fetch-models` downloads it with the models into
      `src/omr/model/onnxruntime-web/`: three files, plus LICENSE, version 1.31.1, each pinned by
      SHA-256 in `omrModelSources.js`.
    - The manifest records it.
    - Serving it to the browser is M6, together with the models.
  - **Same runtime on both sides.**
    - Run on the same runtime, the port and upstream agree byte for byte (checked with
      onnxruntime-node too).
    - Across runtimes they don't: onnxruntime-web and onnxruntime-node differ by about 1e-6. That
      swapped two detections of equal rounded confidence on page 0.
    - So the reference (`tools/omr/dump-musicocr-layout.mjs`) runs MusicOCR's own modules on the
      fetched onnxruntime-web, on one thread, like the tests. Two runs give the same bytes.
  - Tests (95 checks):
    - **front end, for each of the three Rondo pages:** the reference detections plus the page
      give, through `build`, the same symbols, staves, systems and bars. It needs no models, so
      it runs on a fresh clone.
    - **detector, for each page:** the page gives the same detections. It needs the models.
    - The three pages are now committed in `test/omr-tests/pages/` (1.2 MB), so the front end is
      checked everywhere and coverage holds without models: 90.3 % of lines without models,
      91.4 % with them.
    - Changing one front-end constant fails the check.
  - Speed: about 2.4 s for a 600×800 page, on one thread in Node, for two detector passes plus
    the front end. A full A4/300 dpi page is read at the same model size, so it should cost about
    the same; M7 measures it.
  - Staff groups (braces and brackets) are detections here. The writer turns them into `groups`
    in M5, and the mapper already handles those (M2).
  - Not done: the 28m detector isn't checked (it's the same code with other weights).

- **M3 done.**
  - `src/omr/input/`: every decoder returns the same shape, `{ width, height, data }`, 1 byte a
    pixel, with transparency blended on white.
    - `decodePngToGrayscale`:
      - covers every colour type and bit depth, Adam7 interlacing, tRNS and alpha;
      - checks the CRC of every chunk;
      - gives clear errors for damaged or cut-short files.
      - Change from §2: it inflates with `DecompressionStream`, not `node:zlib`, so the same
        module runs in Node and in a browser with no `node:` import.
    - `decodeJpegToGrayscale` uses vendored jpeg-js 0.4.4 (`src/omr/lib/jpeg-js`, BSD-3; the
      only change is its export). It reads baseline and progressive files and refuses images
      over 100 MP.
    - EXIF orientation is read from the JPEG `APP1` segment and from the PNG `eXIf` chunk, all
      8 orientations (`readExifOrientation`, `orientGrayscale`).
    - `decodeImageToGrayscale` picks the decoder from the file's first bytes. In a browser,
      other formats (WebP, GIF…) go through `createImageBitmap` and a canvas
      (`decodeImageWithCanvas`); in Node they're an error that names the format.
    - `renderPdfPagesToGrayscale(bytes, { pdfjs, dpi = 300, pages, createCanvas, onPage })`
      takes pdf.js as a parameter. **Vendoring pdf.js moves to M6** (35 MB unpacked, needs
      serving with its worker); M6 also wires the `pdfjs` argument. Tested here against a
      stand-in pdf.js and canvas; a real PDF is checked once the browser path exists (M6).
  - `src/omr/vision/`:
    - `correctPageOrientation`:
      - **Deskew:** ink points of a copy at most 1000 px on a side are projected at angles up
        to ±5°, coarse then fine (0.02°). The angle with the sharpest projection is the staff
        lines' angle. The page is rotated with bilinear sampling onto a canvas that holds all
        of it.
      - **Quarter turns:** a page turned 90° lines up 1.5× better with x and y swapped.
      - **Not done: telling 180° (and 270° from 90°).** Staff lines can't show it. Left to the
        detector's confidence once it runs (M4/M5).
    - `flattenIllumination`:
      - the paper is estimated from block maxima (a fortieth of the page), spread to the
        neighbouring blocks and smoothed;
      - each pixel is divided by that estimate, then the median of the paper is scaled to
        white.
    - Speed at A4/300 dpi (2480×3508):
      - decode: PNG 70 ms, JPEG 180 ms;
      - orientation: 0.22 s;
      - illumination: 0.22 s.
  - Tests (`npm run test:omr:all`, 89 checks):
    - **Picture fixtures.** `test/omr-tests/input/` holds 32 of them, made by
      `tools/omr/make-input-fixtures.mjs`:
      - 21 PNGs from its own encoder, which uses all five row filters and splits the IDAT;
      - 10 JPEGs from `cjpeg` (baseline, progressive, gray, colour, EXIF orientations 2–8);
      - 1 PNG with EXIF orientation 6 in an `eXIf` chunk.

      Expected PNG images are computed from the values written, not decoded; ffmpeg decodes
      the gray ones to the same bytes. JPEGs must be within 2 gray levels on average of their
      source; an ignored orientation misses by 66 or more.
    - **Unit cases:**
      - deskew on pages drawn directly at 2°, −3.3° and 0.6° (found within 0.1°);
      - sideways pages, level and at 1.5°;
      - uneven light;
      - damaged PNGs and wrong formats;
      - PDF page sizes and page choice.
- **M2 done.**
  - `createReading` (`src/omr/reading/`) takes the tap-point dump (the plain JSON form of `built`)
    to a reading v1. It was pulled forward from M5, so the upstream pages give real golden
    readings; M5 hands the live `built` to it in the same JSON form. On the way it:
    - groups chord members into one event;
    - finds tuplet runs that have no brackets, treating equal ratios (`3/2`, `6/4`) as one run;
    - puts written pitches back under octave signs (upstream applies the sign to them);
    - places dynamics and clefs on events, hairpins across bar lines by x on one staff.

    All three pages give exactly the pitches of upstream's MusicXML.
  - `buildPageSchemaFromReading` (`src/omr/pageSchema/`, one function per file) and
    `src/omr/translateReadingToMsq.js`.
    - Layout: one MSQ line per system. Clefs are restated at line starts; the key is
      `for each line`. A cancel to C is written with its naturals mid-line and as plain
      `c major` at a line start.
    - Stems: the reader's, else by voice or the middle line. Beams come from level-1 beams.
    - Braces and brackets come from groups and from parts with several staves.
    - Spans: ties (`tied after`/`tied before` across lines), slurs, hairpins, octave signs (a
      one-unit sign becomes a unit mark), pedals, voltas, segno/coda, measure rests and similes.
    - Repairs, as in §2.4:
      - gaps become rests;
      - a short voice is padded only when rests fit exactly;
      - an overfull voice is kept and reported;
      - a missing stave is filled with rests;
      - spans that can't be placed are dropped;
      - nearby clefs stand in for ones MSQ lacks.
    - Every repair and every unit under `confidenceCommentThreshold` (0.6) goes into one comment
      at the top of the page, one line each ("line 2, measure 3, stave 1, voice 1, unit 5: the
      pitch (0.42)"). Placing each comment beside its unit would need the serializer's line
      numbers before it runs, so that waits for a real need.
  - Tests: `npm run test:omr:all` (`scripts/omr-tests.js`, `--only=`), part of `test:all`.
    - 3 upstream readings and 5 `hand-*` readings (piano spans, structure, repairs, ensemble,
      voices/ties/tuplets).
    - Each one is checked for validity, golden MSQ, no parse errors and a parse-back fixed point.
    - Plus 13 unit cases. All need no models.
  - Serializer fixes found by the mapper; both covered by the new source
    `key-change-at-line-start`, 414 tests:
    - a new key at a line start, with a key `for each line` in force, used to come back as an
      extra measure. Now the key goes first after `new line` and the other commands use their
      standalone forms;
    - `with measure rest` after a time or key signature didn't parse. Rests now come right after
      the bar lines.
  - Not in v1 of the mapper:
    - instrument titles (no OCR);
    - `beamed with only primary line`;
    - which side a tie goes;
    - comments next to their units (see above).

    Playback pitches are taken on trust: only printed accidentals are written, and MSQ applies the
    key and the measure's earlier accidentals. To be checked against the MIDI in M7.
- **M1.5 done.** 413 serializer tests (227 original, 176 copied visual tests, `visual-all-in-one`,
  `big-multi-line-score`, 8 `schema-only-*`); serializer split into one function per file.
- **M1 done.**
  - `npm run omr:fetch-models [-- --detector 2m|28m|both]`: pinned by HF revision + SHA-256 +
    size in `src/omr/omrModelSources.js`; idempotent, resumes `.part` files, writes
    `src/omr/model/onnx/manifest.json`. DocAligner is left out (no dewarp in v1).
  - **Tap point found:** MusicOCR's `writeTree` (`write.js`) does the meter, rhythm Viterbi,
    accidentals, ties, slurs and beams into an in-memory tree `built`, then emits XML. The reading
    is taken from `built` right before the XML (one hook: `tools/omr/musicocr-tap.patch`). So M5's
    `createReading` converts `built`; we never parse MusicXML.
  - `src/omr/reading/readingShape.md` (reading v1) and `classCoverage.md` (all 270 classes, 37
    families). Not decoded upstream, so `later`: glissandos, tremolos, quarter-tone accidentals.
  - Reference fixtures: `test/omr-tests/upstream/` — three Clementi pages (public domain), dumped
    at the tap point with the MusicXML beside them; deterministic; 36/38/37 measures, matching the
    reference bar numbers. Regenerate with `tools/omr/dump-musicocr-tap.mjs`.
  - First timing: ~1.7 s/page, 2m detector, onnxruntime-node on CPU. The test pages are small
    (585×792 px); the §3 budget is for A4 at 300 dpi and is measured in M7.
  - Deferred to M6: the `browser.importmap` entry `#msq/omr/`. Nothing copies `src/omr` to
    `/js/msq/omr/` until the API exists, and the worker tree already covers it, so an entry now
    would point nowhere. Also M6: `omr:setup`, the symlinks.

## 9. Open points (recommendations in brackets)
1. **PDF in Node:** [browser only; Node takes pages that are already rendered; optional canvas
   backend later.]
2. **Built-in OCR:** [later; v1 uses the `textBlocks` input.]
3. **Which runtime stays:** [decided at M9 using M7/M8 data.]
4. **[new] Layout:** [keep the source system breaks by default; `options.reflow: true` lets MSQ
   lay out.]
5. **[new] Photo dewarp:** [not in v1; revisit if the phone-photo OMR-NED is above 2× the scan
   result.]
6. **[new] Mirror license:** **resolved in M1.** `pauldubois98/musicocr-models` is Apache-2.0
   (model card, LICENSE and NOTICE), exported from copisteria @ `c685f280` and checked against
   PyTorch to 1e-4. We download it pinned; no self-export needed.

## Sources for §1.1
- [MusicOCR / pauldubois98/OpticalMusicRecognition](https://github.com/pauldubois98/OpticalMusicRecognition)
- [kobimusic/copista-2m](https://huggingface.co/kobimusic/copista-2m) · [kobimusic/copisteria](https://huggingface.co/kobimusic/copisteria)
- [Sheet to Sound (oemer port)](https://pianomode.com/omr-scanner/) · [oemer](https://github.com/BreezeWhite/oemer)
- [zahraj-mi (homr-web)](https://github.com/romanzdk/zahraj-mi)
- [NoteLens](https://github.com/mendicelliangelo/NoteLens)
- [Luckolite Score-OMR](https://github.com/Luckolite/Score-OMR)
