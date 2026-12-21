# The four suites — MuSemantiQ docs

> Documentation for MuSemantiQ: the MSQ language, the JavaScript API, the web components and the tools.

# The Four Suites

MuSemantiQ is tested with golden files. Every test is a piece of MSQ. A run makes everything the engine makes of it and compares each output, byte for byte, with a committed copy.

## [](https://musemantiq.com/docs/testing/the-suites#what-each-suite-checks)What Each Suite Checks

- **Visual** (`scripts/visual-tests.js`): the SVG and everything the parser makes, once per music font.
- **Audio** (`scripts/audio-tests.js`): the same, plus the MIDI and the MIDI settings.
- **Serializer** (`scripts/serializer-tests.js`): a round trip. A parsed page is written back as MSQ, the text is compared with the expected MSQ, and then it's parsed again and must give the same page back, with no errors.
- **OMR** (`scripts/omr-tests.js`): sheet music recognition, from what it reads on a page to MSQ. It needs no models, so it runs on a fresh clone.

## [](https://musemantiq.com/docs/testing/the-suites#where-the-serializer-tests-come-from)Where the Serializer Tests Come From

The serializer suite has four kinds of tests, all run by the same `npm run test:serializer:all`:

1. **Small tests**, one feature each, written for the serializer.
2. **Copies of the visual tests**, named `visual-…`. Every visual test is parsed once and stored as serializer inputs, so every score the engine can draw also has to survive being written back as MSQ. One more, `visual-all-in-one`, is all of them in one document, one page each, so that anything that leaks from one page into the next shows up.
3. **Sources**, the MSQ in `test/serializer-tests/sources/`, which go where the visual tests don't, like `big-multi-line-score`: two pages, more than twenty lines, ties and slurs across bar lines, cross-stave notes and voltas.
4. **Schema-only tests**, named `schema-only-…`. Their page schema is written by hand, not by the parser, the way an importer would hand it over: without stems, with a slur that crosses a line break, with a rest between the named heights. The parser fills in what such a schema leaves out, so it can't come back the same. Instead it must pass `isPageSchemaValid`, and the page it parses back to must give the same page when it's written and parsed once more.

The copies and the sources are made by a script, which you run again when you add a visual test or a source, or when a change to the serializer changes its wording:

```
node scripts/copy-visual-tests-into-serializer-tests.js
```

**Side note:** its expected MSQ is whatever the serializer writes at the time, so read the diff before you commit it.

## [](https://musemantiq.com/docs/testing/the-suites#what-the-omr-tests-check)What the OMR Tests Check

Recognition turns a picture into a *reading*: every note, rest and mark it found, with how sure it is of each. A mapper turns the reading into MSQ. The OMR suite tests both halves without running the models:

1. **Readings.** `test/omr-tests/upstream/` holds three pages as MusicOCR decoded them, dumped just before it writes MusicXML. Each is turned into a reading, which must equal `readings/expected/<page>.json`.
2. **MSQ.** Every reading in `readings/expected/` is turned into MSQ: those three pages, and the `hand-…` readings written for what the pages don't have, like octave signs, voltas, a missing stave or a bar that doesn't add up. For each one:  the page schema must pass `isPageSchemaValid`; the text must equal `msq/expected/<name>.msq`; the text must parse with no errors; the page it parses to, written and parsed once more, must come back the same.
3. **Pictures.** Every PNG and JPEG in `test/omr-tests/input/` is decoded and compared with the image it must give: exactly for a PNG, within a small average difference for a JPEG, which is lossy. They cover every kind of PNG (each colour type and bit depth, interlaced, transparent) and JPEG (baseline, progressive, gray, colour) and every EXIF orientation a phone can write. `input/fixtures.json` says what each one tests; `tools/omr/make-input-fixtures.mjs` makes them.
4. **Small cases** in `test/omr-tests/unit-cases.js`, `purejsCases.js` and `textCases.js`, one rule each: durations, tuplets, keys, stems, the braces and brackets of a score, the comments for places to check, damaged files, PDF pages, straightening and evening out the light of a page drawn at an angle, the flags of `msq omr`, the benchmark's metric, each op of the pure-JS runtime (the convolution against a plain loop that follows its definition), and where printed words go: on a page made up for it, the title, the subtitles, an instrument title across its part, a tempo mark, lyrics split at hyphens, in verses by their height under each note, a text label, and the junk (a lone letter, measure numbers, pencil) left out.
5. **Layouts.** The detector and the front end are ported from MusicOCR, so they are checked against it. `layouts/expected/<page>.json` is what MusicOCR's own code found on the three pages in `pages/`: every symbol the detector saw, and the staves, systems and bars the front end made of them. The port must find exactly the same:  **front end**: from those symbols and the page, the same staves, systems and bars. This one runs everywhere. **detector**: from the page, the same symbols. This one needs the models, and is skipped with a notice until `npm run omr:fetch-models` has been run. Both sides run the models with the same runtime, ONNX Runtime Web on one thread. Two runtimes agree only to about a millionth, which is enough to swap two symbols the detector is equally sure of.
6. **Decoder.** From those symbols and what the evidence model made of each (`upstream/<page>.tokens.json`, recorded with the rest), the decoder has to give the page MusicOCR decoded, `upstream/<page>.tap.json`, byte for byte. It needs no models.
7. **Image to MSQ.** Each page in `pages/` is read from start to end, image to MSQ. The decoded page has to equal `upstream/<page>.tap.json`, and the MSQ `msq/expected/<page>.msq`. This one needs the models, and takes about 8 seconds a page.
8. **Files.** Two of the pages go through `translateFilesToMsqPageFiles`, as `msq omr` runs it: the page files must be named in order and equal the expected MSQ, and the file of all pages must parse back without errors. This one needs the models too.
9. **Words.** Each page in `pages/` is read with Tesseract as well, and the words it found, and where they went, must equal `texts/expected/<page>.json`. This one needs Tesseract, from the same command, and is skipped with a notice without it. The `hand-texts` reading checks the other half: words in a reading, written as MSQ, with a double quote that must not break the text.
10. **Metronome.** A page of metronome marks MSQ drew (`benchmark/generated-text/omr-metronome-marks`) is read from start to end, and each measure must have the tempo mark printed on it: the word, the note and the number. It needs the models and Tesseract.

## [](https://musemantiq.com/docs/testing/the-suites#how-well-recognition-reads)How Well Recognition Reads

The OMR suite checks that recognition reads the same as MusicOCR, not how well it reads. That is measured by the benchmark, which is not part of `npm run test:all`: it needs the models, and it takes about 6 minutes, or about 13 with the `visual` set.

```
npm run omr:benchmark
npm run omr:benchmark -- --set=rondo
npm run omr:benchmark -- --only=pitch --size=28m
# draw every visual test, once, for the visual set
npm run omr:benchmark:draw-visual
npm run omr:benchmark -- --set=visual
```

It reads every page of five sets, in `test/omr-tests/benchmark/`:

| Set | Pages | What is printed on them comes from |
| `rondo` | three phone photos of a printed Clementi Rondo, with pencil marks on it | a MIDI of the piece, by measure (`rondo/manifest.json`) |
| `generated` | 24 visual tests, drawn by MSQ itself | their MSQ |
| `generated-scan` | the same pages, turned by 1°, blurred, grainy and saved as JPEG | their MSQ |
| `visual` | every visual test but those with errors on purpose (176), drawn by MSQ: drawn by `npm run omr:benchmark:draw-visual` into `benchmark/visual/`, which git ignores, and measured only when it's there | their MSQ |
| `generated-text` | 9 visual tests with printed words (titles, instrument titles, tempo and metronome marks, lyrics, the counts of rests of several measures), and a page of metronome marks written for the benchmark, in `benchmark/sources/` | their MSQ; every verse of lyrics counts, and a syllable in the wrong verse is a word wrong |

Each page is read to MSQ, the MSQ is parsed back, and the notes it sounds are compared with the notes printed on the page. The **note error rate** is how many notes (and bar lines) a person has to add, remove or change, over how many there are. A note at the right pitch but the wrong time counts. The **pitch error rate** is the same for the pitches alone. A rest of several measures counts as that many measures. Repeats, grace notes, articulations, breath marks, arpeggios, glissandos and tremolos are left out on both sides, because they change how the music is played, not what is written: the engine plays a tremolo as many notes, and a glissando as the notes between its ends, none of them printed. A measure with nothing in it, as visual tests start with to declare their staves, isn't counted, and a simile of measures is counted as the measures it repeats, as many times as it is counted, on both sides.

The printed words are measured too: **words found** is how many of the printed words were read as the same word, in the same role (a title, a lyric, a tempo mark, an instrument title or a label), and **words right** is how many of the words read are such words. For the Rondo photos, the words printed are written down by hand in `rondo/texts.json`.

The results go to `benchmark/results.json`, with the machine and the models they were measured with. Running one set, with `--set`, keeps the other sets' results; a run with `--only` writes nothing.

**Side note:** the generated pages are made by `tools/omr/render-benchmark-pages.mjs` (from the visual tests, or from `benchmark/sources/` for a page written for the benchmark), which draws them in headless Chrome, because Node has no canvas. You run it again only when the list of pages changes.

## [](https://musemantiq.com/docs/testing/the-suites#what-each-test-makes)What Each Test Makes

Each test makes one file per kind of output, named after the test:

| Output | Visual | Audio | Serializer |
| `svg` | yes | yes |  |
| `midi` |  | yes |  |
| `page-schema` | yes | yes | input |
| `html-highlights` | yes | yes |  |
| `errors` | yes | yes |  |
| `custom-styles` | yes | yes | input |
| `comments` | yes | yes | input |
| `char-progressions` | yes |  |  |
| `midi-settings` |  | yes | input |
| `msq` |  |  | yes |

A test passes only when every output matches.

## [](https://musemantiq.com/docs/testing/the-suites#running-them)Running Them

One suite:

```
npm run test:visual:all
npm run test:audio:all
npm run test:serializer:all
npm run test:omr:all
```

All four, one after another:

```
npm run test:all
```

Only the tests whose name contains a word (all four runners accept it):

```
npm run test:visual:all -- --only=chord
```

You have to remember the following:

- `--only` matches any part of the name, so `--only=chord` also runs `connection-ties-in-chords`.
- Every run writes the `actual/` files of every test it ran, pass or fail.
- Every run updates `list-of-passed-tests.json` and `list-of-failed-tests.json`. The visual and audio runners keep the verdicts of tests an `--only` run skipped; the serializer runner does not.
- A failing run prints how many tests failed, and the visual and audio runners print the address of the [Test viewer](https://musemantiq.com/docs/dev-tools/test-viewer).

## [](https://musemantiq.com/docs/testing/the-suites#where-the-files-are)Where the Files Are

```
test/
  visual-tests/
    bravura/
      msq/                  the inputs, one .txt per test
      svg/expected/         what a run must produce
      svg/actual/           what the last run produced
      page-schema/…         one folder per kind of output
      list-of-passed-tests.json
      list-of-failed-tests.json
    leland/                 the same tests, for Leland
  audio-tests/              the same shape
  serializer-tests/
    page-schema/expected/   the inputs, with custom-styles/, midi-settings/ and comments/
    msq/expected/           the MSQ they must serialize to
    sources/                MSQ written only for the serializer, copied into the inputs
  omr-tests/
    upstream/               the same pages as MusicOCR decoded them (.tap.json), with its MusicXML
                            and the evidence model's reading of every symbol (.tokens.json)
    readings/expected/      the readings: made from upstream/, or written by hand (hand-…)
    msq/expected/           the MSQ each reading must turn into
    input/                  pictures, with expected/<name>.pgm, what each must decode to
    pages/                  the three pages read from start to end
    layouts/expected/       what MusicOCR found on them, the port must find the same
    texts/expected/         the words read on those pages, and where they went
    benchmark/              the pages the benchmark reads, what is printed on them, and its results
    unit-cases.js           the small cases (also purejsCases.js, textCases.js)
```

- The visual runner runs one suite per folder in `test/visual-tests/`, so a new font is a new folder.
- An input can have several pages, separated by a line `====next page====`.
- A test's name is its file name up to the first dot: a family, then what it's about, like `chords-basics` or `error-measure-not-found`.

Read next: [Baselines](https://musemantiq.com/docs/testing/baselines)
