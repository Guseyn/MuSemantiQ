<img src="logo.png" width="300"></img>

**M**u**S**emanti**Q** (**MSQ**) is a text language for music and the engine that reads it.
You write music as plain text, and the engine turns it into an engraved score (**SVG**) and
a performance (**MIDI**). The parser follows fixed rules, so the same text always gives the
same output, and a command it can't read is reported as an error on its line.

MSQ is plain JavaScript. It runs in Node.js (22 or newer) and in modern browsers, with no build
step and no runtime dependencies.

The text below:

```text
page line width is 300
background color is white

measure
treble clef
1/4 c d e f g a b c5 with stem down
```

is rendered as:

<img src="readme-score-1.svg" height="200"></img>

Watch the demo video:

<a href="https://www.youtube.com/watch?v=P6U2wcGhmIU"><img src="https://i.ytimg.com/vi/P6U2wcGhmIU/maxresdefault.jpg" width="560" alt="Demo video: Write Sheet Music with Plain Words"></a>

To write your own, start with [Your First Notes](https://musemantiq.com/docs/language/first-notes).

## What MSQ gives you

### Toolkit

- **[Low-Level API](https://musemantiq.com/docs/api/overview)** (`src/api.js`): functions that
  turn MSQ text into SVG and MIDI, and a parsed page back into MSQ text.
- **[Worker](https://musemantiq.com/docs/worker/overview)** (`src/worker.js`): SVG and MIDI
  generation in a Web Worker.
- **[Web Components](https://musemantiq.com/docs/components/overview)** (`web-components/`):
  `msq-svg`, `msq-midi`, `msq-svg-midi` and `msq-editor` show a score, a player or an editor
  for the MSQ text inside them.
- **[Showdown Extensions](https://musemantiq.com/docs/showdown/overview)**
  (`showdown-extensions/`): turn `msq-…` fenced blocks in markdown into web components.

### Apps

- **[Browser app](https://musemantiq.com/docs/examples/browser-app)**
  ([`browser-app/`](browser-app)): an example page with all the web components on it.
- **[CLI](https://musemantiq.com/docs/examples/cli)** ([`cli-app/`](cli-app)): makes SVG and
  MIDI files from MSQ text in the terminal.
- **[Documentation](https://musemantiq.com/docs/getting-started/what-it-is)** ([`docs/`](docs)):
  the landing page and the documentation site.
- **[Dev tools](https://musemantiq.com/docs/dev-tools/overview)** ([`dev-tools/`](dev-tools)):
  the app for working on MSQ itself:
  - **[Test viewer](https://musemantiq.com/docs/dev-tools/test-viewer)**: shows expected and
    actual output of every test side by side.
  - **[Font viewer](https://musemantiq.com/docs/dev-tools/font-viewer)**: shows every glyph of
    a music font.
  - **[Font generator](https://musemantiq.com/docs/dev-tools/music-font-generator)**: makes
    JavaScript font tables from a SMuFL font.
  - **[Magenta sound font generator](https://musemantiq.com/docs/dev-tools/soundfont-generator)**:
    makes a sound font for the player.
  - **[Adding a feature](https://musemantiq.com/docs/dev-tools/adding-a-feature)**: how to take a
    new command from the language to the drawer.

### Tests

- **[Test suites](https://musemantiq.com/docs/testing/the-suites)** ([`test/`](test)): visual,
  audio and serializer tests, which compare everything the engine makes with saved files.
- **[Baselines](https://musemantiq.com/docs/testing/baselines)**: how to accept a new expected
  output.
- **[Coverage](https://musemantiq.com/docs/testing/coverage)**: how much of `src/` the tests run.

## What is in `src/`

- **[`language/`](src/language)**: everything about the text. It parses MSQ into a *page schema*
  (the page as JSON), checks that schema, and writes it back as MSQ text.
- **[`drawer/`](src/drawer)**: draws a page schema as SVG. It holds the drawing code for every
  element, the page styles and the music fonts.
- **[`midi/`](src/midi)**: turns a page schema into MIDI. It works out when each note sounds, for
  how long and how loud.

Next to them, `api.js` is the public API, `worker.js` wraps it for a Web Worker, and `utils.js`
has a base64 helper.
