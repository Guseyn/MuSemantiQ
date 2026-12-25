# Adding a Feature

<nav is="docs-contents"></nav>

A feature goes through the engine in one direction: from the text to the page schema, and from the page schema to SVG and MIDI. Let's follow one that already exists, the [breath mark](/docs/language/breath-marks), from the language to the drawer. A new feature takes the same steps.

```msq-editor opens-with=text
measure
treble clef
c d e with breath mark before
```

## 1. Language: Read the Command

- Describe the words of the command in [regexps.js](https://github.com/Guseyn/MuSemantiQ/blob/main/src/language/parser/scenarios/static-objects/regexps.js). For the breath mark it's `withBreathMarkBefore`. The names of its types are in `breathMarks.js`, in the same folder.
- Add a **scenario** to a file in [main-set](https://github.com/Guseyn/MuSemantiQ/tree/main/src/language/parser/scenarios/main-set). Its `condition` says whether the words are this command, and its `action` writes the result into the page schema. In short, it looks like this:

```js
scenarios['note with breath mark before'] = {
  requiredCommandProgression: 'note',
  condition: (…) => regexps.withBreathMarkBefore.test(tokenValues),
  action: (…) => { lastChordParamsValue.breathMarkBefore = { type: breathMarkType } }
}
```

- If the command works on chords too, copy the scenario in `addChordSetupScenarios.js` with `copyScenarioWithDifferentRequiredCommandProgression`.
- If you made a new scenario file, add it to `createParserScenarios.js`. The order matters, because the first scenario that matches wins.

More about scenarios you can read in the [parser's README](https://github.com/Guseyn/MuSemantiQ/blob/main/src/language/parser/README.md).

## 2. Page Schema: Describe the New Data

- Add the new property to [pageSchema.js](https://github.com/Guseyn/MuSemantiQ/blob/main/src/language/schema/pageSchema.js), with its type and possible values. For the breath mark it's `breathMarkBefore`.

## 3. Serializer: Write It Back as Text

- Add a function to [serializer](https://github.com/Guseyn/MuSemantiQ/tree/main/src/language/serializer) and call it where it belongs. For the breath mark, `serializeModifiers.js` calls `serializeBreathMark.js`.

## 4. Editor: Highlight and Suggest the Command

- Add a scenario with the same name to both sets in [adapter-sets](https://github.com/Guseyn/MuSemantiQ/tree/main/src/language/parser/scenarios/adapter-sets): `highlight` and `highlight-without-ref-ids`.
- Add the command to the [autocomplete lists](https://github.com/Guseyn/MuSemantiQ/blob/main/web-components/editor/listsOfPossibleOptionsToCompleteWordByProgressionOfCommandsFromScenarios.js).

## 5. Drawer: Draw It

- Add a drawing function to the matching folder in [elements](https://github.com/Guseyn/MuSemantiQ/tree/main/src/drawer/elements). The breath mark is in `marks-on-units/breath-marks/`. Build the shape with the helpers in `basic/`, like `createPath` and `createGroup`.
- Give the drawing the same `ref-ids` as in the `highlight` scenario, so the editor can link the words to it.
- Put its spacing in [generateStyles.js](https://github.com/Guseyn/MuSemantiQ/blob/main/src/drawer/generateStyles.js).
- If it needs a new glyph, add it to every font in [music-js](https://github.com/Guseyn/MuSemantiQ/tree/main/src/drawer/font/music-js). The [Font viewer](/docs/dev-tools/font-viewer) can trace it for you.
- Call your function from the one that draws its parent. For the breath mark it's `drawVoicesOnMultipleStaves.js`.

## 6. MIDI: Play It

You need this step only if the feature can be heard.

- Handle the property in [generateMidi.js](https://github.com/Guseyn/MuSemantiQ/blob/main/src/midi/generateMidi.js). A breath mark delays the notes after it, and `calculateBreathMarksTimeAdjustment.js` works out by how much.

## 7. Tests and Docs

- Add a test with the new command in the [Test viewer](/docs/dev-tools/test-viewer): a visual one, and an audio one if the feature can be heard.
- Check what it drew, then accept it, as described in [Baselines](/docs/testing/baselines).
- Copy the visual tests into the serializer tests, so the new command is also written back as text, and run everything:

```bash
node scripts/copy-visual-tests-into-serializer-tests.js
npm run test:all
```

- Add a page about the command to `docs/web-app/static/md/language/`, and list it in [sitemap.js](https://github.com/Guseyn/MuSemantiQ/blob/main/docs/web-app/static/js/docs/sitemap.js).

Read next: [The Test Suites](/docs/testing/the-suites)
