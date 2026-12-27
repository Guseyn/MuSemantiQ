# The test suites — MuSemantiQ docs

> How MuSemantiQ is tested: the visual, audio and serializer suites, what each one checks, and how to run them.

# The Test Suites

MuSemantiQ is tested with golden files. Every test is a piece of MSQ. A run makes everything the engine makes of it and compares each output, byte for byte, with a committed copy.

## [](https://musemantiq.com/docs/testing/the-suites#what-each-suite-checks)What Each Suite Checks

- **Visual** (`scripts/visual-tests.js`): the SVG and everything the parser makes, once per music font.
- **Audio** (`scripts/audio-tests.js`): the same, plus the MIDI and the MIDI settings.
- **Serializer** (`scripts/serializer-tests.js`): a round trip. A parsed page is written back as MSQ, the text is compared with the expected MSQ, and then it's parsed again and must give the same page back, with no errors.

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
```

All of them, one after another:

```
npm run test:all
```

Only the tests whose name contains a word (every runner accepts it):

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
```

- The visual runner runs one suite per folder in `test/visual-tests/`, so a new font is a new folder.
- An input can have several pages, separated by a line `====next page====`.
- A test's name is its file name up to the first dot: a family, then what it's about, like `chords-basics` or `error-measure-not-found`.

Read next: [Baselines](https://musemantiq.com/docs/testing/baselines)
