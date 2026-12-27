# Low-Level API — MuSemantiQ docs

> Generate SVG scores and MIDI from text in plain JavaScript, in Node.js or in the browser: every function of the MuSemantiQ API, with examples.

# Low-Level API

## [](https://musemantiq.com/docs/api/overview#how-it-works)How It Works

Before we look at the functions, let's go through a few decisions behind them, because they define how you work with the whole toolkit.

1. **Plain ES modules.** Every file in `src` is a standard module with `import` and `export`, so Node.js and browsers load it as it is.
2. **Import maps.** Inside `src`, modules import each other as `#msq/…`. In Node.js the `imports` are configured in `package.json`, and in the browser `<script type="importmap">` does that.
3. **No build.** No bundler, no transpiler, no `npm install`. You copy `src` and use it.
4. **The same API for the browser and Node.js.** The same functions, the same arguments, the same results. Only the font config differs: file paths in Node.js, URLs in the browser.

Here is how the engine works, step by step:

1. First, we load the fonts declared in the **font configuration**. This gives us the glyph shapes of each font.
2. From the loaded fonts, we take their names, the **supported font names**. These are the only fonts our MSQ text is allowed to choose.
3. Then we parse the **MSQ text** into the page structure, the **page schema**, and pull out any **custom styles** and **MIDI settings** written in it. A font chosen in the text must be one of the **supported font names**.
4. The glyph shapes, combined with our **custom styles**, give us the **page styles**.
5. The **page schema** and the **page styles** give us **SVG**.
6. The **page schema** and the **MIDI settings** give us **MIDI**.

That's the whole pipeline. Every function below is one of these steps.

## [](https://musemantiq.com/docs/api/overview#setup-and-a-full-example)Setup and a Full Example

Setup

First, download MuSemantiQ next to your project:

```
# download the main branch as a zip
curl -L https://github.com/Guseyn/MuSemantiQ/archive/refs/heads/main.zip -o MuSemantiQ.zip
# unpack it
unzip MuSemantiQ.zip
# name the folder MuSemantiQ
mv MuSemantiQ-main MuSemantiQ
```

Then copy `src` from `MuSemantiQ` into your project, as the `msq` folder:

```
# go to your project
cd your-project
# make the folder for MSQ
mkdir msq
# copy src into it, the fonts included
rsync -a --delete ../MuSemantiQ/src/ msq/
```

Finally, add the imports to your `package.json` and mark the package as a module, so that every `#msq/…` import inside `msq` resolves:

```
{
  "type": "module",
  "imports": {
    "#msq/drawer/*": "./msq/drawer/*",
    "#msq/language/*": "./msq/language/*",
    "#msq/midi/*": "./msq/midi/*",
    "#msq/api.js": "./msq/api.js"
  }
}
```

Full Example

```
// render.js

import fs from 'fs'

import {
  setupFonts,
  supportedFontNamesFrom,
  generateIntermediateStructuresForMultiplePages,
  generateStylesForMultiplePages,
  generateSvgForMultiplePages,
  generateMidiForMultiplePages
} from '#msq/api.js'

// the fonts, as paths into your copy
const fontConfig = {
  'chord-letters': {
    'gentium plus': './msq/drawer/font/chord-letters/GentiumPlus-Regular.ttf'
  },
  'text': {
    'noto-serif': {
      'regular': './msq/drawer/font/text/NotoSerif-Regular.ttf',
      'bold': './msq/drawer/font/text/NotoSerif-Bold.ttf'
    }
  },
  'music': {
    'bravura': {
      'font': './msq/drawer/font/music/Bravura.otf',
      'js': '#msq/drawer/font/music-js/bravura.js'
    }
  }
}

// one file per page, in the order of their names: 1.txt, 2.txt, …, 10.txt
const multiplePagesText = fs.readdirSync('pages')
  .sort((left, right) => left.localeCompare(right, undefined, { numeric: true }))
  .map((fileName) => fs.readFileSync(`pages/${fileName}`, 'utf-8'))

// load the fonts once; the only async call
const supportedFontSources = await setupFonts(fontConfig)

// the names of those fonts, which the pages may choose
const supportedFontNames = supportedFontNamesFrom(supportedFontSources)

// parse every page; a mistake is reported, never thrown
const {
  pageSchemaForEachPage,
  errorsForEachPage,
  customStylesForEachPage,
  midiSettingsForEachPage
} = generateIntermediateStructuresForMultiplePages({
  multiplePagesText,
  supportedFontNames
})

// print user errors from the parser, page by page
errorsForEachPage.forEach((errors, pageIndex) => {
  errors.forEach((error) => console.error(`page ${pageIndex + 1}: ${error.trim()}`))
})

// merge the styles of each page with the defaults and the loaded fonts
const pageStylesForEachPage = generateStylesForMultiplePages({
  customStylesForEachPage,
  supportedFontSources
})

// draw every page into one SVG, one under another
const svg = generateSvgForMultiplePages({
  pageSchemaForEachPage,
  pageStylesForEachPage
})

// perform every page as one piece
const midi = generateMidiForMultiplePages({
  pageSchemaForEachPage,
  midiSettingsForEachPage
})

// write both files
fs.writeFileSync('score.svg', svg)
fs.writeFileSync('score.mid', midi.data)
```

Let's say this is the first page, `pages/1.txt`:

```
default tempo is "1/4 = 76"

title is "A Short Piece"

measure
treble clef
c d e f
```

And this is the second one, `pages/2.txt`:

```
measure
g a b c5
```

Run the script:

```
# run the script from the root of your project
node render.js
```

And you get the score, [`score.svg`](https://musemantiq.com/images/api/score.svg), and the MIDI file, [`score.mid`](https://musemantiq.com/images/api/score.mid).

## [](https://musemantiq.com/docs/api/overview#functions)Functions

### [](https://musemantiq.com/docs/api/overview#1-setupfonts)1. setupFonts

```
async function setupFonts(fontConfig)
```

Purpose

Loads every font the engine draws with. It's the only async function here, because it's the only one that reads files. So call it once and keep what it returns.

Arguments

`fontConfig`: the fonts, by name, in three categories; optional in Node, where a category you leave out keeps its default, and required in full in the browser, where every entry is a URL.

```
{
  'chord-letters': { [name]: pathToTtf },
  'text': { [name]: { regular: pathToTtf, bold: pathToTtf } },
  'music': { [name]: { font: pathToSmuflOtf, js: moduleOfItsGlyphTable } }
}
```

Returns

A promise of `supportedFontSources`, the same tree with every file loaded:

- `chord-letters`: each chord-letter font, by name, as an opentype.js font.
- `text.regular`, `text.bold`: each text font, by name, as an opentype.js font.
- `music`: each music font, by name, as an opentype.js font; only braces are drawn from it.
- `music-js`: each music font's glyph table, by name;

### [](https://musemantiq.com/docs/api/overview#2-supportedfontnamesfrom)2. supportedFontNamesFrom

```
function supportedFontNamesFrom(supportedFontSources)
```

Purpose

Lists the names of the fonts you loaded, so the parser accepts `music font is …`, `text font is …` and `chord letters font is …` for exactly those.

Arguments

`supportedFontSources`: what [setupFonts](https://musemantiq.com/docs/api/overview#1-setupfonts) returned.

```
{ 'chord-letters': { … }, 'text': { regular: { … }, bold: { … } }, 'music': { … }, 'music-js': { … } }
```

Returns

`supportedFontNames`, the names by category, for the parse functions:

- `chord-letters`: the name of each chord-letter font.
- `music`: the name of each music font.
- `text`: the name of each text font, once, whether it was loaded as regular, bold or both.

### [](https://musemantiq.com/docs/api/overview#3-generateintermediatestructuresforsinglepage)3. generateIntermediateStructuresForSinglePage

```
function generateIntermediateStructuresForSinglePage({
  pageText,
  applyHighlighting,
  applyOnlyHighlightingWithoutRefIds,
  progressionOfCommandsFromScenarios,
  supportedFontNames
})
```

Purpose

Parses the MSQ text of one page into everything the rest of the pipeline needs, in one pass. It tries to parse as much as it can, and it never throws on mistakes in the text. Instead, it returns them in the `errors` property, so you decide what to do with them.

Arguments

`pageText`: the MSQ text of one page; required.

```
'measure\ntreble clef\nc d e f'
```

`applyHighlighting`: whether to build the highlighted source for the editor; `true` by default, and `false` skips it, which is all you want when you only draw or play.

```
true
```

`applyOnlyHighlightingWithoutRefIds`: only highlight, with no ref ids, no page schema and no MIDI settings; this is the cheap parse that, for example, the editor runs on every keystroke. **false** by default.

```
false
```

`progressionOfCommandsFromScenarios`: the progression of commands to start from, for parsing from the middle of a text. Empty by default.

```
[]
```

`supportedFontNames`: the font names a page may choose; by default the built-in ones, so pass what [supportedFontNamesFrom](https://musemantiq.com/docs/api/overview#2-supportedfontnamesfrom) returns for the fonts you loaded.

```
{ 'chord-letters': [ 'gentium plus' ], 'music': [ 'bravura' ], 'text': [ 'noto-serif' ] }
```

Returns

One object:

- `pageSchema`: what the page means: measures, staves, voices and units, as plain JSON.
- `errors`: one string per line the parser could not use, naming the command and the line.
- `customStyles`: the style commands of the page, as written, for example `{ musicFont: 'leland' }`.
- `midiSettings`: the MIDI settings of the page, for example `{ defaultTempo: '"1/4 = 76"' }`.
- `comments`: the `comment:` blocks, each with its `text`, its quote and its line numbers.
- `highlightsHtmlBuffer`: the source as an array of HTML fragments, each token in a `<span>` with a `ref-id`; `join('')` it before use.
- `mapOfCharIndexesWithProgressionOfCommandsFromScenarios`: for every character of the source, the progression of commands at that point. It can be used by the editor for autocompletion of commands.

### [](https://musemantiq.com/docs/api/overview#4-generateintermediatestructuresformultiplepages)4. generateIntermediateStructuresForMultiplePages

```
// also in '#msq/language/api.js'
function generateIntermediateStructuresForMultiplePages({
  multiplePagesText,
  applyHighlighting,
  applyOnlyHighlightingWithoutRefIds,
  progressionOfCommandsFromScenarios,
  supportedFontNames
})
```

Purpose

The same parse, once per page, plus `pageIndex` and `measureIndexOnPage` written on every measure, which the MIDI ref ids are built from.

Arguments

`multiplePagesText`: the text of each page, in order; MSQ has no page break, so you split the text yourself, usually at `====next page====`, which is exported as `PAGE_DELIMITER` (see [below](https://musemantiq.com/docs/api/overview#15-page_delimiter)).

```
[ 'measure\nc d e f', 'measure\ng a b c5' ]
```

The other four are the same as in [generateIntermediateStructuresForSinglePage](https://musemantiq.com/docs/api/overview#3-generateintermediatestructuresforsinglepage), and apply to every page.

Returns

One object, with one array entry per page:

- `pageSchemaForEachPage`: the page schema of each page.
- `errorsForEachPage`: the errors of each page.
- `customStylesForEachPage`: the custom styles of each page; a style set on one page is not carried into the next.
- `midiSettingsForEachPage`: the MIDI settings of each page.
- `commentsForEachPage`: the comments of each page.
- `htmlHighlightsForEachPage`: the highlighted source of each page.
- `mapOfCharIndexesWithProgressionOfCommandsFromScenariosForEachPage`: the progression of commands of each page.

### [](https://musemantiq.com/docs/api/overview#5-generatestylesforsinglepage)5. generateStylesForSinglePage

```
function generateStylesForSinglePage({
  customStyles,
  supportedFontSources
})
```

Purpose

Merges a page's custom styles with the defaults and picks its fonts out of the loaded ones. The page schema says what to draw, and this says how it looks.

Arguments

`customStyles`: what `generateIntermediateStructuresForSinglePage` returned under that name.

```
{ musicFont: 'leland', intervalBetweenStaveLines: '10' }
```

`supportedFontSources`: what `setupFonts` returned.

```
{ 'chord-letters': {…}, 'text': {…}, 'music': {…}, 'music-js': {…} }
```

Returns

`pageStyles`:

- `pageStyles`: one flat object of a few hundred entries, the numbers, colours, fonts and glyphs the drawer reads, with every distance already multiplied by the interval between stave lines (**8.5** by default).

### [](https://musemantiq.com/docs/api/overview#6-generatestylesformultiplepages)6. generateStylesForMultiplePages

```
function generateStylesForMultiplePages({
  customStylesForEachPage,
  supportedFontSources
})
```

Purpose

`generateStylesForSinglePage` once per page, with the same loaded fonts for all of them.

Arguments

`customStylesForEachPage`: what `generateIntermediateStructuresForMultiplePages` returned under that name.

```
[ { musicFont: 'leland' }, {} ]
```

`supportedFontSources`: what `setupFonts` returned.

```
{ 'chord-letters': {…}, 'text': {…}, 'music': {…}, 'music-js': {…} }
```

Returns

`pageStylesForEachPage`:

- `pageStylesForEachPage`: the page styles of each page, in order.

### [](https://musemantiq.com/docs/api/overview#7-generatesvgforsinglepage)7. generateSvgForSinglePage

```
function generateSvgForSinglePage({
  pageSchema,
  pageStyles,
  left,
  top
})
```

Purpose

Draws one page. You get a string, so it's up to you where it goes: a file, the DOM or anywhere else.

Arguments

`pageSchema`: the page to draw.

```
{ measuresParams: [ … ] }
```

`pageStyles`: what `generateStylesForSinglePage` returned.

```
{ intervalBetweenStaveLines: 8.5, … }
```

`left`, `top`: move the page right and down, in SVG units, by adding empty space; **0** by default.

```
0, 0
```

Returns

The SVG:

- a string with one `<svg>` element in it, where every drawn element carries a `ref-ids` attribute naming what it belongs to.

### [](https://musemantiq.com/docs/api/overview#8-generatesvgformultiplepages)8. generateSvgForMultiplePages

```
function generateSvgForMultiplePages({
  pageSchemaForEachPage,
  pageStylesForEachPage,
  left,
  top,
  intervalBetweenPages
})
```

Purpose

Draws every page into one SVG, stacked from top to bottom. If you want one SVG per page, call `generateSvgForSinglePage` for each one instead.

Arguments

`pageSchemaForEachPage`: the pages to draw, in order.

```
[ { measuresParams: [ … ] }, { measuresParams: [ … ] } ]
```

`pageStylesForEachPage`: what `generateStylesForMultiplePages` returned.

```
[ { … }, { … } ]
```

`left`, `top`: place the first page, as in the single-page form; **0** by default.

```
0, 0
```

`intervalBetweenPages`: the space between two pages, in SVG units; **15** by default, and it is read as `intervalBetweenPages || 15`, so **0** gives you **15**.

```
15
```

Returns

The SVG:

- a string with one `<svg>` element that holds every page.

### [](https://musemantiq.com/docs/api/overview#9-generatemidiforsinglepage)9. generateMidiForSinglePage

```
function generateMidiForSinglePage({
  pageSchema,
  midiSettings
})
```

Purpose

Plays one page. It needs no styles and no fonts, because nobody has ever heard a font.

Arguments

`pageSchema`: the page to perform, with `pageIndex` and `measureIndexOnPage` on every measure, which the single-page parser does not set, so set them as the Browser example above does, or the ref ids come out as `note-NaN-…`.

```
{ measuresParams: [ { pageIndex: 0, measureIndexOnPage: 0, … } ] }
```

`midiSettings`: what `generateIntermediateStructuresForSinglePage` returned under that name.

```
{ defaultTempo: '"1/4 = 76"', defaultInstrument: 'flute' }
```

Returns

One object; a page with no measures gives an empty `Buffer` instead:

- `data`: the MIDI file, a `Buffer` in Node and a `Uint8Array` in the browser.
- `timeStampsMappedWithRefsOn`: for each moment in seconds, what starts sounding then, as `{ 0.5: [ { refId, duration, pageIndex, measureIndexOnPage } ] }`.
- `refsOnMappedWithTimeStamps`: for each page index, when each unit starts, as `{ 0: { 'note-1-1-1-1-1': 0 } }`.

### [](https://musemantiq.com/docs/api/overview#10-generatemidiformultiplepages)10. generateMidiForMultiplePages

```
function generateMidiForMultiplePages({
  pageSchemaForEachPage,
  midiSettingsForEachPage
})
```

Purpose

Plays every page as one continuous piece, because music doesn't stop at the end of a page. So a repeat on the second page can go back to the first one, and there is no silence between pages.

Arguments

`pageSchemaForEachPage`: what `generateIntermediateStructuresForMultiplePages` returned under that name, with `pageIndex` and `measureIndexOnPage` already set.

```
[ { measuresParams: [ … ] }, { measuresParams: [ … ] } ]
```

`midiSettingsForEachPage`: the MIDI settings of each page; `default instrument` is taken from the page a note is on, and `default tempo` only from the first page.

```
[ { defaultTempo: '"1/4 = 76"' }, {} ]
```

Returns

The same object as the single-page form, for the whole document:

- `data`: one MIDI file for every page.
- `timeStampsMappedWithRefsOn`: every entry carries the `pageIndex` it came from.
- `refsOnMappedWithTimeStamps`: keyed by page index first, so the same ref id on two pages does not collide.

### [](https://musemantiq.com/docs/api/overview#11-ispageschemavalid)11. isPageSchemaValid

```
function isPageSchemaValid(pageSchema)
```

Purpose

Checks the structure of a page schema against `src/language/schema/pageSchema.js`, not its music, so four whole notes in a measure of **2/4** pass with flying colours. It is for schemas that did not come from the parser: built by hand, or changed after parsing.

Arguments

`pageSchema`: the page schema to check.

```
{ measuresParams: [ { stavesParams: [ { voicesParams: [ [ { unitDuration: 0.3 } ] ] } ] } ] }
```

Returns

**true** when the page schema is valid, **false** when it is not. To find out what is wrong, `validatePageSchema(pageSchema)` from `#msq/language/schema/validatePageSchema.js` returns the validator's `errors`, each with a `stack` naming the path to the value and what is wrong with it.

### [](https://musemantiq.com/docs/api/overview#12-areallpageschemasvalid)12. areAllPageSchemasValid

```
function areAllPageSchemasValid(pageSchemas)
```

Purpose

Checks every page at once, with the same rules as `isPageSchemaValid`. It's handy in tests, where one answer for the whole document is all you need.

Arguments

`pageSchemas`: the page schema of each page.

```
[ { measuresParams: [ … ] }, { measuresParams: [ … ] } ]
```

Returns

A boolean:

- **true** when every page schema is valid, **false** as soon as one is not.

### [](https://musemantiq.com/docs/api/overview#13-serializesinglepage)13. serializeSinglePage

```
// also in '#msq/language/api.js'
function serializeSinglePage({
  pageSchema,
  customStyles,
  midiSettings,
  comments
})
```

Purpose

The reverse of [generateIntermediateStructuresForSinglePage](https://musemantiq.com/docs/api/overview#3-generateintermediatestructuresforsinglepage): a parsed page written back as MSQ text. Parsing that text gives the same page schema, custom styles, MIDI settings and comments.

The text is normalised, it's not a copy of what you typed: one spelling for each command, stem directions always stated, one unit per line. So it will rarely give you back your original characters, and it's not meant to.

It's also how you get MSQ from a page schema that didn't come from the parser, for example one built by an importer. Such a schema has to pass [isPageSchemaValid](https://musemantiq.com/docs/api/overview#11-ispageschemavalid) first. What is written for things the parser never makes, like a missing stem direction or a slur that crosses a line break, is listed in the header of `src/language/serializer/serialize.js`.

Arguments

The four structures `generateIntermediateStructuresForSinglePage` returns under the same names, so a parse result can be handed back as it is. Only `pageSchema` is required.

```
const { pageSchema, customStyles, midiSettings, comments } = generateIntermediateStructuresForSinglePage({ pageText })
const msqText = serializeSinglePage({ pageSchema, customStyles, midiSettings, comments })
```

Returns

A string: the MSQ text of the page, ending with a new line.

### [](https://musemantiq.com/docs/api/overview#14-serializemultiplepages)14. serializeMultiplePages

```
// also in '#msq/language/api.js'
function serializeMultiplePages({
  pageSchemaForEachPage,
  customStylesForEachPage,
  midiSettingsForEachPage,
  commentsForEachPage
})
```

Purpose

The reverse of [generateIntermediateStructuresForMultiplePages](https://musemantiq.com/docs/api/overview#4-generateintermediatestructuresformultiplepages): every page is written as `serializeSinglePage` writes it, and the pages are joined with `PAGE_DELIMITER`. Splitting the result at `PAGE_DELIMITER` and parsing each part gives the pages back.

Arguments

The arrays `generateIntermediateStructuresForMultiplePages` returns under the same names, one entry per page. Only `pageSchemaForEachPage` is required.

```
const parsed = generateIntermediateStructuresForMultiplePages({
  multiplePagesText: text.split(PAGE_DELIMITER)
})
const msqText = serializeMultiplePages(parsed)
```

Returns

A string: the MSQ text of every page, separated by `PAGE_DELIMITER`. Every page after the first starts on the line after the delimiter, so the comments of each page keep their line numbers.

### [](https://musemantiq.com/docs/api/overview#15-page_delimiter)15. PAGE_DELIMITER

```
// also in '#msq/language/api.js'
const PAGE_DELIMITER = '====next page===='
```

The line that separates pages in an MSQ document. The parser doesn't split pages itself, so you split the text at this line before calling `generateIntermediateStructuresForMultiplePages`, and `serializeMultiplePages` joins the pages with it. The CLI, the test suites and the apps use it too, so all of them agree on what a page break is.

Read next: [Worker](https://musemantiq.com/docs/worker/overview)
