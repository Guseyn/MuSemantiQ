# Adding a feature — MuSemantiQ docs

> How to add a feature to MuSemantiQ, step by step, from a new command in the language to the score and the playback.

# Adding a Feature

A feature goes through the engine in one direction: from the text to the page schema, and from the page schema to SVG and MIDI. Let's follow one that already exists, the [breath mark](https://musemantiq.com/docs/language/breath-marks), from the language to the drawer. A new feature takes the same steps.

## [](https://musemantiq.com/docs/dev-tools/adding-a-feature#1-language-read-the-command)1. Language: Read the Command

- Describe the words of the command in [regexps.js](https://github.com/Guseyn/MuSemantiQ/blob/main/src/language/parser/scenarios/static-objects/regexps.js). For the breath mark it's `withBreathMarkBefore`. The names of its types are in `breathMarks.js`, in the same folder.
- Add a **scenario** to a file in [main-set](https://github.com/Guseyn/MuSemantiQ/tree/main/src/language/parser/scenarios/main-set). Its `condition` says whether the words are this command, and its `action` writes the result into the page schema. In short, it looks like this:

```
scenarios['note with breath mark before'] = {
  requiredCommandProgression: 'note',
  condition: (…) => regexps.withBreathMarkBefore.test(tokenValues),
  action: (…) => { lastChordParamsValue.breathMarkBefore = { type: breathMarkType } }
}
```

- If the command works on chords too, copy the scenario in `addChordSetupScenarios.js` with `copyScenarioWithDifferentRequiredCommandProgression`.
- If you made a new scenario file, add it to `createParserScenarios.js`. The order matters, because the first scenario that matches wins.

More about scenarios you can read in the [parser's README](https://github.com/Guseyn/MuSemantiQ/blob/main/src/language/parser/README.md).

## [](https://musemantiq.com/docs/dev-tools/adding-a-feature#2-page-schema-describe-the-new-data)2. Page Schema: Describe the New Data

- Add the new property to [pageSchema.js](https://github.com/Guseyn/MuSemantiQ/blob/main/src/language/schema/pageSchema.js), with its type and possible values. For the breath mark it's `breathMarkBefore`.

## [](https://musemantiq.com/docs/dev-tools/adding-a-feature#3-serializer-write-it-back-as-text)3. Serializer: Write It Back as Text

- Add a function to [serializer](https://github.com/Guseyn/MuSemantiQ/tree/main/src/language/serializer) and call it where it belongs. For the breath mark, `serializeModifiers.js` calls `serializeBreathMark.js`.

## [](https://musemantiq.com/docs/dev-tools/adding-a-feature#4-editor-highlight-and-suggest-the-command)4. Editor: Highlight and Suggest the Command

- Add a scenario with the same name to both sets in [adapter-sets](https://github.com/Guseyn/MuSemantiQ/tree/main/src/language/parser/scenarios/adapter-sets): `highlight` and `highlight-without-ref-ids`.
- Add the command to the [autocomplete lists](https://github.com/Guseyn/MuSemantiQ/blob/main/web-components/editor/listsOfPossibleOptionsToCompleteWordByProgressionOfCommandsFromScenarios.js).

## [](https://musemantiq.com/docs/dev-tools/adding-a-feature#5-drawer-draw-it)5. Drawer: Draw It

- Add a drawing function to the matching folder in [elements](https://github.com/Guseyn/MuSemantiQ/tree/main/src/drawer/elements). The breath mark is in `marks-on-units/breath-marks/`. Build the shape with the helpers in `basic/`, like `createPath` and `createGroup`.
- Give the drawing the same `ref-ids` as in the `highlight` scenario, so the editor can link the words to it.
- Put its spacing in [generateStyles.js](https://github.com/Guseyn/MuSemantiQ/blob/main/src/drawer/generateStyles.js).
- If it needs a new glyph, add it to every font in [music-js](https://github.com/Guseyn/MuSemantiQ/tree/main/src/drawer/font/music-js). The [Font viewer](https://musemantiq.com/docs/dev-tools/font-viewer) can trace it for you.
- Call your function from the one that draws its parent. For the breath mark it's `drawVoicesOnMultipleStaves.js`.

## [](https://musemantiq.com/docs/dev-tools/adding-a-feature#6-midi-play-it)6. MIDI: Play It

You need this step only if the feature can be heard.

- Handle the property in [generateMidi.js](https://github.com/Guseyn/MuSemantiQ/blob/main/src/midi/generateMidi.js). A breath mark delays the notes after it, and `calculateBreathMarksTimeAdjustment.js` works out by how much.

## [](https://musemantiq.com/docs/dev-tools/adding-a-feature#7-tests-and-docs)7. Tests and Docs

- Add a test with the new command in the [Test viewer](https://musemantiq.com/docs/dev-tools/test-viewer): a visual one, and an audio one if the feature can be heard.
- Check what it drew, then accept it, as described in [Baselines](https://musemantiq.com/docs/testing/baselines).
- Copy the visual tests into the serializer tests, so the new command is also written back as text, and run everything:

```
node scripts/copy-visual-tests-into-serializer-tests.js
npm run test:all
```

- Add a page about the command to `docs/web-app/static/md/language/`, and list it in [sitemap.js](https://github.com/Guseyn/MuSemantiQ/blob/main/docs/web-app/static/js/docs/sitemap.js).

Read next: [The Test Suites](https://musemantiq.com/docs/testing/the-suites)
