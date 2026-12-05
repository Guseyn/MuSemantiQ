# Web Components

<nav is="docs-contents"></nav>

## How It Works

1. Each web component is a `<template is="msq-*">` with an `is` attribute, and you write music inside of it. The browser doesn't show what is inside of a `<template>`, so nothing appears until the element is rendered.
2. All elements on the page use one worker. All the heavy work happens there, so the page doesn't freeze, even if it has a lot of scores.
3. `<template is="msq-font-loader">` loads fonts once, under a name, and only then shows what is inside of it. This way, elements inside of it wait for the fonts, and you don't need to write any code for that.
4. Each element is rendered only once, when it appears on the page. It replaces itself with `<div data-rendered-by="msq-...">` and puts the result into its shadow root, so the styles of your page don't affect it.
5. Reading a picture of sheet music, with `<template is="msq-omr">` or the editor's picture button, runs in a second worker, so a page that takes seconds to read doesn't hold back the scores being drawn. `<template is="msq-omr-models-loader">` names the recognition models, and they're loaded the first time a picture is read.
6. If you make a mistake in the music, you'll see it in a panel inside of the element. If you make a mistake in the setup, for example you forget a font name, the element stays invisible, and you'll see the error in the console.

Below is a diagram of how the elements, the page and the worker work together:

1. `<template is="msq-font-loader">` sends the **font config** with the `fonts.setup` message, and the worker loads the fonts and keeps them as **supported font sources**, under the name in the `data-font-sources-reference` attribute.
2. Once the fonts are ready, the loader puts its content on the page, and each element in it sends its **MSQ text** with its own message: `<template is="msq-svg">` with the `svg.generate` message, `<template is="msq-midi">` with the `midi.generate` message, `<template is="msq-svg-midi">` with the `svg.midi.generate` message and `<template is="msq-editor">` with the `svg.midi.text.generate` message.
3. The worker runs the **low-level API** on the text with those fonts.
4. Each element puts what comes back, the **score**, the **player** or both, into its own shadow root.

```mermaid
flowchart LR
  fontLoader@{ icon: "material:tune", label: "msq-font-loader", pos: "b", h: 36, w: 36 }
  elements@{ icon: "material:code", label: "msq-svg<br>msq-midi<br>msq-svg-midi<br>msq-editor", pos: "b", h: 36, w: 36 }
  supportedFontSources@{ icon: "material:font-download", label: "supportedFontSources", pos: "b", h: 36, w: 36 }
  engine@{ icon: "material:memory", label: "low-level API", pos: "b", h: 36, w: 36 }
  score@{ icon: "material:image", label: "score", pos: "b", h: 36, w: 36 }
  player@{ icon: "material:play-circle", label: "player", pos: "b", h: 36, w: 36 }
  subgraph page [" page "]
    fontLoader
    elements
  end
  subgraph worker [" one worker for the page "]
    supportedFontSources
    engine
  end
  subgraph result [" page "]
    score
    player
  end
  %% each element sends its own message, named in the gap before the worker
  fontsSetup["fonts.setup"]
  generate["svg.generate<br>midi.generate<br>svg.midi.generate<br>svg.midi.text.generate"]
  fontLoader e1@--- fontsSetup
  fontsSetup e2@--> supportedFontSources
  elements e3@--- generate
  generate e4@--> engine
  supportedFontSources e5@--> engine
  engine e6@--> score
  engine e7@--> player
  %% the arrows move, from what we write to what we get
  e1@{ animation: fast }
  e2@{ animation: fast }
  e3@{ animation: fast }
  e4@{ animation: fast }
  e5@{ animation: fast }
  e6@{ animation: fast }
  e7@{ animation: fast }
  %% the docs' primary colour, for every icon, arrow and frame
  classDef default stroke:#EE5253
  linkStyle default stroke:#EE5253
  style page stroke:#EE5253
  style worker stroke:#EE5253
  style result stroke:#EE5253
  %% a message is only its name, with no box around it
  style fontsSetup fill:none,stroke:none
  style generate fill:none,stroke:none
```

## Setup and a Full Example

<details is="e-details">
<summary>Setup</summary>

First, download MuSemantiQ next to your project:

```sh
# download MuSemantiQ as a zip
curl -L https://github.com/Guseyn/MuSemantiQ/archive/refs/heads/main.zip -o MuSemantiQ.zip
# unpack it
unzip MuSemantiQ.zip
# name the folder MuSemantiQ
mv MuSemantiQ-main MuSemantiQ
```

Then generate the worker, which the components talk to:

```sh
# go to your project
cd your-project
# make the folder for MSQ in your static js folder
mkdir -p static/js/msq
# generate the worker: src, with every #msq/… import made relative
node ../MuSemantiQ/scripts/create-msq-worker.js -o static/js/msq/worker
```

Copy `web-components` next to the worker. The components start it from `../../worker/worker.js`, relative to their own folder, so the two folders have to stay side by side:

```sh
# copy the components next to the worker
rsync -a --delete ../MuSemantiQ/web-components/ static/js/msq/web-components
```

Copy `language` next to them as well. The editor parses on the page itself, to colour what you type:

```sh
# copy the language, which the editor parses with on the page
rsync -a --delete ../MuSemantiQ/src/language/ static/js/msq/language
```

Copy the font files. The glyph tables are already in the worker, under `drawer/font/music-js/`:

```sh
# the fonts come with the worker, under drawer/font/ (the .otf/.ttf files are copied too)
```

Finally, add an import map to your page, because the components import each other and the language through `#msq/…` specifiers:

```html
<!-- the #msq/… specifiers the components import each other through -->
<script type="importmap">
  {
    "imports": {
      "#msq/web-components/": "/js/msq/web-components/",
      "#msq/language/": "/js/msq/language/"
    }
  }
</script>
```

</details>

<details is="e-details">
<summary>Full Example</summary>

```html
<!-- static/index.html -->
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>A Short Piece</title>
    <!-- the #msq/… specifiers the components import each other through -->
    <script type="importmap">
      {
        "imports": {
          "#msq/web-components/": "/js/msq/web-components/",
          "#msq/language/": "/js/msq/language/"
        }
      }
    </script>
    <!-- define the elements this page uses -->
    <script type="module">
      import '#msq/web-components/msq-font-loader-template.js'
      import '#msq/web-components/msq-editor-template.js'
      // only for reading pictures of sheet music:
      // import '#msq/web-components/msq-omr-models-loader-template.js'
      // import '#msq/web-components/msq-omr-template.js'
    </script>
  </head>
  <body>
    <!-- load the fonts under the name myFonts, then show what is inside -->
    <template
      is="msq-font-loader"
      data-font-sources-reference="myFonts"
      data-font-config-src="/js/font-config.json"
    >
      <!-- an editor that waits for those fonts -->
      <template is="msq-editor" data-font-sources="myFonts" data-file-name="a-short-piece">
        title is "A Short Piece"

        measure
        treble clef
        c d e f g
      </template>
    </template>
  </body>
</html>
```

</details>

The font config it points at, `static/js/font-config.json`:

```json
{
  "chord-letters": {
    "gentium plus": "/js/msq/worker/drawer/font/chord-letters/GentiumPlus-Regular.ttf"
  },
  "text": {
    "noto-serif": {
      "regular": "/js/msq/worker/drawer/font/text/NotoSerif-Regular.ttf",
      "bold": "/js/msq/worker/drawer/font/text/NotoSerif-Bold.ttf"
    }
  },
  "music": {
    "bravura": {
      "font": "/js/msq/worker/drawer/font/music/Bravura.otf",
      "js": "/js/msq/worker/drawer/font/music-js/bravura.js"
    }
  }
}
```

Serve `static/` with any static server, and open http://localhost:8080:

```sh
# serve static/ on port 8080; npx fetches http-server the first time
npx http-server static -p 8080
```

As a result, you will get an editor that opens on its score:

```msq-editor file-name=a-short-piece
title is "A Short Piece"

measure
treble clef
c d e f g
```

## Elements

### 1. `<template is="msq-font-loader">`

```html
<template is="msq-font-loader" data-font-sources-reference data-font-config data-font-config-src>
  …elements that need the fonts…
</template>
```

<details is="e-details">
<summary>Purpose</summary>

Loads the fonts into the worker under a name, then puts its own content on the page. It draws nothing itself; its whole job is to make the others wait.

</details>

<details is="e-details">
<summary>Attributes</summary>

`data-font-sources-reference` attribute: the name the fonts are registered under; required, and a name can be registered only once per page.

```html
data-font-sources-reference="myFonts"
```

`data-font-config` attribute: the font config, inline, as JSON; give this or the `data-font-config-src` attribute, not both.

```html
data-font-config='{ "chord-letters": {…}, "text": {…}, "music": {…} }'
```

`data-font-config-src` attribute: a URL the font config is fetched from, which must answer successfully with JSON.

```html
data-font-config-src="/js/font-config.json"
```

</details>

<details is="e-details">
<summary>Renders</summary>

- its own content, as a copy, once every font has loaded; until then nothing inside it starts, because the content of a `<template>` is inert.

</details>

### 2. `<template is="msq-svg">`

```html
<template is="msq-svg" data-font-sources data-file-name>
  …MSQ…
</template>
```

<details is="e-details">
<summary>Purpose</summary>

Engraves the music as an SVG score, and nothing else. It is the cheapest of the components that engrave, since it loads no player and no sound font.

</details>

<details is="e-details">
<summary>Attributes</summary>

`data-font-sources` attribute: the name a `<template is="msq-font-loader">` registered its fonts under; required.

```html
data-font-sources="myFonts"
```

`data-file-name` attribute: the name of the downloaded file, without the extension; a random id by default.

```html
data-file-name="a-short-piece"
```

</details>

<details is="e-details">
<summary>Renders</summary>

- the score.
- a toolbar, on hover or focus: download the SVG, open it in a new tab, copy the MSQ.
- an errors panel under the score, only when the parser had something to report.

For example:

```msq-svg file-name=a-short-piece
title is "A Short Piece"

measure
treble clef
c d e f
```

</details>

### 3. `<template is="msq-midi">`

```html
<template is="msq-midi" data-sound-font data-file-name>
  …MSQ…
</template>
```

<details is="e-details">
<summary>Purpose</summary>

Turns the music into a MIDI file and gives you a player for it. It draws no score, so it is the one component that needs no fonts and no loader.

</details>

<details is="e-details">
<summary>Attributes</summary>

`data-sound-font` attribute: the URL of a Magenta-format sound font; empty means Magenta's own, from `storage.googleapis.com`.

```html
data-sound-font="/magenta-sound-font/FluidR3_GM"
```

`data-file-name` attribute: the name of the downloaded MIDI file, without the extension; a random id by default.

```html
data-file-name="a-short-tune"
```

</details>

<details is="e-details">
<summary>Renders</summary>

- a player: play and stop, the elapsed and the total time, and a seek bar; only one player on a page plays at a time.
- two buttons beside it: download the MIDI file, copy the MSQ.
- an errors panel, only when the parser had something to report.

For example:

```msq-midi file-name=a-short-tune
measure
treble clef
c d e f
```

</details>

### 4. `<template is="msq-svg-midi">`

```html
<template is="msq-svg-midi" data-font-sources data-highlight-color data-sound-font data-file-name>
  …MSQ…
</template>
```

<details is="e-details">
<summary>Purpose</summary>

The score with a player under it, each note highlighted while it sounds. Click a note in the score and the player jumps to it.

</details>

<details is="e-details">
<summary>Attributes</summary>

`data-font-sources` attribute: the name a `<template is="msq-font-loader">` registered its fonts under; required.

```html
data-font-sources="myFonts"
```

`data-highlight-color` attribute: the colour of a note while it sounds; **#C40233** by default.

```html
data-highlight-color="#1f7a8c"
```

`data-sound-font` attribute: the URL of a Magenta-format sound font, as in `<template is="msq-midi">`.

```html
data-sound-font="/magenta-sound-font/FluidR3_GM"
```

`data-file-name` attribute: the name of both downloaded files, without the extension; a random id by default.

```html
data-file-name="two-staves"
```

</details>

<details is="e-details">
<summary>Renders</summary>

- the score, with the same toolbar as `<template is="msq-svg">`.
- the player, with the same buttons as `<template is="msq-midi">`.
- an errors panel, only when the parser had something to report.

For example:

```msq-svg-midi file-name=a-short-piece
title is "A Short Piece"

measure
treble clef
c d e f
```

</details>

### 5. `<template is="msq-editor">`

```html
<template
  is="msq-editor"
  data-font-sources
  data-opens-with
  data-file-name
  data-highlight-color
  data-sound-font
  data-editor-height
  data-editor-font-family
  data-editor-font-size
  data-editor-font-src
  data-navigation-highlight-color
  data-omr-models
>
  …MSQ…
</template>
```

<details is="e-details">
<summary>Purpose</summary>

The score, the player and the source you can edit and render again, in one element. It is the only one that parses on the page itself, to colour what you type between a keystroke and the next paint.

</details>

<details is="e-details">
<summary>Attributes</summary>

`data-font-sources` attribute: the name a `<template is="msq-font-loader">` registered its fonts under; required.

```html
data-font-sources="myFonts"
```

`data-opens-with` attribute: which view shows first, **score** or **text**; **score** by default.

```html
data-opens-with="text"
```

`data-file-name` attribute: the name of the downloaded SVG and MIDI files, without the extension; a random id by default.

```html
data-file-name="editor-example"
```

`data-highlight-color` attribute: the colour of a note while it sounds; **#C40233** by default.

```html
data-highlight-color="#1f7a8c"
```

`data-sound-font` attribute: the URL of a Magenta-format sound font, as in `<template is="msq-midi">`.

```html
data-sound-font="/magenta-sound-font/FluidR3_GM"
```

`data-editor-height` attribute: the height the source view falls back to; **270px** by default, and an editor that opens on the text fits its text instead.

```html
data-editor-height="320px"
```

`data-editor-font-family` attribute: the font of the source, which must be monospace, or the colours drift away from the letters.

```html
data-editor-font-family="'JetBrains Mono', monospace"
```

`data-editor-font-size` attribute: the size of that font; **1em** by default.

```html
data-editor-font-size="0.9em"
```

`data-editor-font-src` attribute: the URL of a font file for the first family in the `data-editor-font-family` attribute.

```html
data-editor-font-src="/font/JetBrainsMono-Regular.ttf"
```

`data-navigation-highlight-color` attribute: the colour of the box that links a word in the source to what it drew; **#f5cd79** by default.

```html
data-navigation-highlight-color="#f5cd79"
```

`data-omr-models` attribute: the name a `<template is="msq-omr-models-loader">` registered the recognition models under. With it, the toolbar has one more button, which reads a photo or a PDF of printed music into the editor (see [below](#7-template-ismsq-omr)).

```html
data-omr-models="myOmrModels"
```

</details>

<details is="e-details">
<summary>Renders</summary>

- the score, the player and the errors panel, as in `<template is="msq-svg-midi">`.
- the source view, with line numbers, colours and suggestions as you type.
- a toolbar: download the SVG, edit or render, copy the MSQ, and the settings of this one element.
- the links between the two views: hold **⌘** or **Ctrl** and click a word to see what it drew, or click a glyph to see the words that drew it.
- with the `data-omr-models` attribute, a button that reads a photo or a PDF of printed music: the MSQ it reads replaces the text, the way typing would, and its score is shown. While it reads, the score is dimmed under a card that says how far along it is and lets you cancel; after, a bar across the top says how many places to check it listed at the top of the text, until you close it.

For example:

```msq-editor file-name=a-short-piece
title is "A Short Piece"

measure
treble clef
c d e f
```

</details>

### 6. `<template is="msq-omr-models-loader">`

```html
<template is="msq-omr-models-loader" data-omr-models-reference data-omr-model-config data-omr-model-config-src>
  …elements that read pictures…
</template>
```

<details is="e-details">
<summary>Purpose</summary>

Names the [sheet music recognition](/docs/omr/overview) models, the way `<template is="msq-font-loader">` names fonts, and puts its own content on the page at once. Unlike the font loader, it loads nothing yet: the models are tens of megabytes, and many visitors never read a picture. They are loaded the first time an element inside reads one, once for the whole page, into the worker recognition runs in.

The models aren't in MuSemantiQ: you download them with `npm run omr:fetch-models` and serve the folder, as [Setup](/docs/omr/setup) says.

</details>

<details is="e-details">
<summary>Attributes</summary>

`data-omr-models-reference` attribute: the name the models are registered under; required, and a name can be registered only once per page.

```html
data-omr-models-reference="myOmrModels"
```

`data-omr-model-config` attribute: the model config, inline, as JSON: what `setupOmrModels` takes in the browser, so `modelUrl` at least; give this or the `data-omr-model-config-src` attribute, not both.

```html
data-omr-model-config='{ "modelUrl": "/omr-model/" }'
```

`data-omr-model-config-src` attribute: a URL the model config is fetched from, which must answer successfully with JSON.

```html
data-omr-model-config-src="/js/omr-model-config.json"
```

</details>

<details is="e-details">
<summary>Renders</summary>

- its own content, at once.

</details>

### 7. `<template is="msq-omr">`

```html
<template is="msq-omr" data-omr-models data-font-sources data-src data-alt data-file-name></template>
```

<details is="e-details">
<summary>Purpose</summary>

Reads a picture of printed music into MSQ, and shows the MSQ in a `<template is="msq-editor">`, so you can compare it with the picture and correct what it read wrong. The picture is an image or a PDF, all of whose pages are read into one text. It's read when you press the button, not when the page loads, because that takes seconds.

It has to be inside a `<template is="msq-omr-models-loader">`, for the models, and inside a `<template is="msq-font-loader">`, for the editor's fonts.

</details>

<details is="e-details">
<summary>Attributes</summary>

`data-omr-models` attribute: the name a `<template is="msq-omr-models-loader">` registered the models under; required.

```html
data-omr-models="myOmrModels"
```

`data-font-sources` attribute: the name a `<template is="msq-font-loader">` registered its fonts under, for the editor; required.

```html
data-font-sources="myFonts"
```

`data-src` attribute: the URL of a picture to show at first; without it, the element waits for one to be chosen.

```html
data-src="/images/sonata-page-1.png"
```

`data-alt` attribute: what the picture shows, for a screen reader; **The sheet music to read** by default.

```html
data-alt="Clementi, Rondo, Op. 36 No. 2: page 1"
```

`data-file-name` attribute: the name of the files the editor downloads, without the extension.

```html
data-file-name="sonata"
```

</details>

<details is="e-details">
<summary>Renders</summary>

- three views, as tabs, each the whole width: **Picture**, **MSQ** and **Side by side**. The last two can be chosen once the picture has been read.
- the picture, and buttons to choose another one and to read it; a picture can also be dropped on it.
- while it reads, the picture dimmed under a card in the middle of the window, with a progress bar and a button to cancel.
- when it's read, the **MSQ** view, with how long it took and how many places to check it listed at the top of the MSQ.
- the MSQ, in a `<template is="msq-editor">`; **Side by side** puts the picture beside it, or above it on a narrow screen, and the picture stays in view while the score scrolls. Reading again makes a new editor.

For example:

```html
<template
  is="msq-omr-models-loader"
  data-omr-models-reference="myOmrModels"
  data-omr-model-config='{ "modelUrl": "/omr-model/" }'
>
  <template
    is="msq-omr"
    data-omr-models="myOmrModels"
    data-font-sources="myFonts"
    data-src="/images/sonata-page-1.png"
  ></template>
</template>
```

The [browser app](/docs/examples/browser-app) has one live, with a photo of a page to read.

</details>

### 8. innerState

```js
template.innerState = 'measure\ntreble clef\nc d e f'
```

<details is="e-details">
<summary>Purpose</summary>

Gives an element its music from script instead of as its content, so nothing in the music is parsed as HTML on the way. Set it before the element is inserted, since an element renders once, when it is connected.

</details>

<details is="e-details">
<summary>Value</summary>

`innerState`: the MSQ text; it is read before the text content.

```js
const template = document.createElement('template', { is: 'msq-svg' })
template.setAttribute('data-font-sources', 'myFonts')
template.innerState = 'measure\ntreble clef\nc d e f'
container.replaceChildren(template)
```

</details>

<details is="e-details">
<summary>Result</summary>

- the same element as if the music had been written inside it; to show different music, build a fresh one.

</details>

### 9. Custom Properties

```css
div[data-rendered-by='template[is="msq-editor"]'] {
  --surface-bg: #fbfaf7;
  --border-radius: 0.5em;
}
```

<details is="e-details">
<summary>Purpose</summary>

Styles a rendered element from your own CSS. The element lives in a shadow root, so your page's styles cannot leak in, and custom properties are the one door left open.

</details>

<details is="e-details">
<summary>Properties</summary>

`--border-color`, `--border-radius`, `--surface-bg`: the border, the corners and the background of the element; **#c0c0c0**, **1em** and **#fff** by default.

```css
--border-color: #c0c0c0; --border-radius: 1em; --surface-bg: #fff;
```

`--font-color`, `--muted-font-color`: the text of the settings and the errors panel, and the quieter text such as line numbers; **#121212** and **#4c5866** by default.

```css
--font-color: #121212; --muted-font-color: #4c5866;
```

`--error-color`, `--error-bg`: the heading and the background of the errors panel; **#c40233** and **#fdf3f5** by default.

```css
--error-color: #c40233; --error-bg: #fdf3f5;
```

`--editor-font-family`, `--editor-font-size`, `--editor-line-height`, `--editor-font-color`, `--editor-height`: the source view of `<template is="msq-editor">`; an attribute that sets the same thing wins over your CSS.

```css
--editor-font-size: 1em; --editor-line-height: 1.4em; --editor-font-color: #1f2d3a; --editor-height: 270px;
```

`--navigation-highlight-color`: the box that links a word to what it drew; **#f5cd79** by default.

```css
--navigation-highlight-color: #f5cd79;
```

</details>

<details is="e-details">
<summary>Result</summary>

- the rendered element in your colours; the score itself is coloured from the music, with the [colour styles](/docs/language/colours).

</details>

Read next: [Showdown Extensions](/docs/showdown/overview)
