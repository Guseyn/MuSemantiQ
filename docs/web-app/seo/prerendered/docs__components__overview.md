# Web Components — MuSemantiQ docs

> Documentation for MuSemantiQ: the MSQ language, the JavaScript API, the web components and the tools.

# Web Components

## [](https://musemantiq.com/docs/components/overview#how-it-works)How It Works

1. Each web component is a `<template is="msq-*">` with an `is` attribute, and you write music inside of it. The browser doesn't show what is inside of a `<template>`, so nothing appears until the element is rendered.
2. All elements on the page use one worker. All the heavy work happens there, so the page doesn't freeze, even if it has a lot of scores.
3. `<template is="msq-font-loader">` loads fonts once, under a name, and only then shows what is inside of it. This way, elements inside of it wait for the fonts, and you don't need to write any code for that.
4. Each element is rendered only once, when it appears on the page. It replaces itself with `<div data-rendered-by="msq-...">` and puts the result into its shadow root, so the styles of your page don't affect it.
5. If you make a mistake in the music, you'll see it in a panel inside of the element. If you make a mistake in the setup, for example you forget a font name, the element stays invisible, and you'll see the error in the console.

Below is a diagram of how the elements, the page and the worker work together:

1. `<template is="msq-font-loader">` sends the **font config** with the `fonts.setup` message, and the worker loads the fonts and keeps them as **supported font sources**, under the name in the `data-font-sources-reference` attribute.
2. Once the fonts are ready, the loader puts its content on the page, and each element in it sends its **MSQ text** with its own message: `<template is="msq-svg">` with the `svg.generate` message, `<template is="msq-midi">` with the `midi.generate` message, `<template is="msq-svg-midi">` with the `svg.midi.generate` message and `<template is="msq-editor">` with the `svg.midi.text.generate` message.
3. The worker runs the **low-level API** on the text with those fonts.
4. Each element puts what comes back, the **score**, the **player** or both, into its own shadow root.

## [](https://musemantiq.com/docs/components/overview#setup-and-a-full-example)Setup and a Full Example

Setup

First, download MuSemantiQ next to your project:

```
# download MuSemantiQ as a zip
curl -L https://github.com/Guseyn/MuSemantiQ/archive/refs/heads/main.zip -o MuSemantiQ.zip
# unpack it
unzip MuSemantiQ.zip
# name the folder MuSemantiQ
mv MuSemantiQ-main MuSemantiQ
```

Then generate the worker, which the components talk to:

```
# go to your project
cd your-project
# make the folder for MSQ in your static js folder
mkdir -p static/js/msq
# generate the worker: src, with every #msq/… import made relative
node ../MuSemantiQ/scripts/create-msq-worker.js -o static/js/msq/worker
```

Copy `web-components` next to the worker. The components start it from `../../worker/worker.js`, relative to their own folder, so the two folders have to stay side by side:

```
# copy the components next to the worker
rsync -a --delete ../MuSemantiQ/web-components/ static/js/msq/web-components
```

Copy `language` next to them as well. The editor parses on the page itself, to colour what you type:

```
# copy the language, which the editor parses with on the page
rsync -a --delete ../MuSemantiQ/src/language/ static/js/msq/language
```

Copy the font files. The glyph tables are already in the worker, under `drawer/font/music-js/`:

```
# the fonts come with the worker, under drawer/font/ (the .otf/.ttf files are copied too)
```

Finally, add an import map to your page, because the components import each other and the language through `#msq/…` specifiers:

```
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

Full Example

```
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

The font config it points at, `static/js/font-config.json`:

```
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

```
# serve static/ on port 8080; npx fetches http-server the first time
npx http-server static -p 8080
```

As a result, you will get an editor that opens on its score:

## [](https://musemantiq.com/docs/components/overview#elements)Elements

### [](https://musemantiq.com/docs/components/overview#1-template-ismsq-font-loader)1. `<template is="msq-font-loader">`

```
<template is="msq-font-loader" data-font-sources-reference data-font-config data-font-config-src>
  …elements that need the fonts…
</template>
```

Purpose

Loads the fonts into the worker under a name, then puts its own content on the page. It draws nothing itself; its whole job is to make the others wait.

Attributes

`data-font-sources-reference` attribute: the name the fonts are registered under; required, and a name can be registered only once per page.

```
data-font-sources-reference="myFonts"
```

`data-font-config` attribute: the font config, inline, as JSON; give this or the `data-font-config-src` attribute, not both.

```
data-font-config='{ "chord-letters": {…}, "text": {…}, "music": {…} }'
```

`data-font-config-src` attribute: a URL the font config is fetched from, which must answer successfully with JSON.

```
data-font-config-src="/js/font-config.json"
```

Renders

- its own content, as a copy, once every font has loaded; until then nothing inside it starts, because the content of a `<template>` is inert.

### [](https://musemantiq.com/docs/components/overview#2-template-ismsq-svg)2. `<template is="msq-svg">`

```
<template is="msq-svg" data-font-sources data-file-name>
  …MSQ…
</template>
```

Purpose

Engraves the music as an SVG score, and nothing else. It is the cheapest of the components that engrave, since it loads no player and no sound font.

Attributes

`data-font-sources` attribute: the name a `<template is="msq-font-loader">` registered its fonts under; required.

```
data-font-sources="myFonts"
```

`data-file-name` attribute: the name of the downloaded file, without the extension; a random id by default.

```
data-file-name="a-short-piece"
```

Renders

- the score.
- a toolbar, on hover or focus: download the SVG, open it in a new tab, copy the MSQ.
- an errors panel under the score, only when the parser had something to report.

For example:

### [](https://musemantiq.com/docs/components/overview#3-template-ismsq-midi)3. `<template is="msq-midi">`

```
<template is="msq-midi" data-sound-font data-file-name>
  …MSQ…
</template>
```

Purpose

Turns the music into a MIDI file and gives you a player for it. It draws no score, so it is the one component that needs no fonts and no loader.

Attributes

`data-sound-font` attribute: the URL of a Magenta-format sound font; empty means Magenta's own, from `storage.googleapis.com`.

```
data-sound-font="/magenta-sound-font/FluidR3_GM"
```

`data-file-name` attribute: the name of the downloaded MIDI file, without the extension; a random id by default.

```
data-file-name="a-short-tune"
```

Renders

- a player: play and stop, the elapsed and the total time, and a seek bar; only one player on a page plays at a time.
- two buttons beside it: download the MIDI file, copy the MSQ.
- an errors panel, only when the parser had something to report.

For example:

### [](https://musemantiq.com/docs/components/overview#4-template-ismsq-svg-midi)4. `<template is="msq-svg-midi">`

```
<template is="msq-svg-midi" data-font-sources data-highlight-color data-sound-font data-file-name>
  …MSQ…
</template>
```

Purpose

The score with a player under it, each note highlighted while it sounds. Click a note in the score and the player jumps to it.

Attributes

`data-font-sources` attribute: the name a `<template is="msq-font-loader">` registered its fonts under; required.

```
data-font-sources="myFonts"
```

`data-highlight-color` attribute: the colour of a note while it sounds; **#C40233** by default.

```
data-highlight-color="#1f7a8c"
```

`data-sound-font` attribute: the URL of a Magenta-format sound font, as in `<template is="msq-midi">`.

```
data-sound-font="/magenta-sound-font/FluidR3_GM"
```

`data-file-name` attribute: the name of both downloaded files, without the extension; a random id by default.

```
data-file-name="two-staves"
```

Renders

- the score, with the same toolbar as `<template is="msq-svg">`.
- the player, with the same buttons as `<template is="msq-midi">`.
- an errors panel, only when the parser had something to report.

For example:

### [](https://musemantiq.com/docs/components/overview#5-template-ismsq-editor)5. `<template is="msq-editor">`

```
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

Purpose

The score, the player and the source you can edit and render again, in one element. It is the only one that parses on the page itself, to colour what you type between a keystroke and the next paint.

Attributes

`data-font-sources` attribute: the name a `<template is="msq-font-loader">` registered its fonts under; required.

```
data-font-sources="myFonts"
```

`data-opens-with` attribute: which view shows first, **score** or **text**; **score** by default.

```
data-opens-with="text"
```

`data-file-name` attribute: the name of the downloaded SVG and MIDI files, without the extension; a random id by default.

```
data-file-name="editor-example"
```

`data-highlight-color` attribute: the colour of a note while it sounds; **#C40233** by default.

```
data-highlight-color="#1f7a8c"
```

`data-sound-font` attribute: the URL of a Magenta-format sound font, as in `<template is="msq-midi">`.

```
data-sound-font="/magenta-sound-font/FluidR3_GM"
```

`data-editor-height` attribute: the height the source view falls back to; **270px** by default, and an editor that opens on the text fits its text instead.

```
data-editor-height="320px"
```

`data-editor-font-family` attribute: the font of the source, which must be monospace, or the colours drift away from the letters.

```
data-editor-font-family="'JetBrains Mono', monospace"
```

`data-editor-font-size` attribute: the size of that font; **1em** by default.

```
data-editor-font-size="0.9em"
```

`data-editor-font-src` attribute: the URL of a font file for the first family in the `data-editor-font-family` attribute.

```
data-editor-font-src="/font/JetBrainsMono-Regular.ttf"
```

`data-navigation-highlight-color` attribute: the colour of the box that links a word in the source to what it drew; **#f5cd79** by default.

```
data-navigation-highlight-color="#f5cd79"
```

Renders

- the score, the player and the errors panel, as in `<template is="msq-svg-midi">`.
- the source view, with line numbers, colours and suggestions as you type.
- a toolbar: download the SVG, edit or render, copy the MSQ, and the settings of this one element.
- the links between the two views: hold **⌘** or **Ctrl** and click a word to see what it drew, or click a glyph to see the words that drew it.

For example:

### [](https://musemantiq.com/docs/components/overview#6-innerstate)6. innerState

```
template.innerState = 'measure\ntreble clef\nc d e f'
```

Purpose

Gives an element its music from script instead of as its content, so nothing in the music is parsed as HTML on the way. Set it before the element is inserted, since an element renders once, when it is connected.

Value

`innerState`: the MSQ text; it is read before the text content.

```
const template = document.createElement('template', { is: 'msq-svg' })
template.setAttribute('data-font-sources', 'myFonts')
template.innerState = 'measure\ntreble clef\nc d e f'
container.replaceChildren(template)
```

Result

- the same element as if the music had been written inside it; to show different music, build a fresh one.

### [](https://musemantiq.com/docs/components/overview#7-custom-properties)7. Custom Properties

```
div[data-rendered-by='template[is="msq-editor"]'] {
  --surface-bg: #fbfaf7;
  --border-radius: 0.5em;
}
```

Purpose

Styles a rendered element from your own CSS. The element lives in a shadow root, so your page's styles cannot leak in, and custom properties are the one door left open.

Properties

`--border-color`, `--border-radius`, `--surface-bg`: the border, the corners and the background of the element; **#c0c0c0**, **1em** and **#fff** by default.

```
--border-color: #c0c0c0; --border-radius: 1em; --surface-bg: #fff;
```

`--font-color`, `--muted-font-color`: the text of the settings and the errors panel, and the quieter text such as line numbers; **#121212** and **#4c5866** by default.

```
--font-color: #121212; --muted-font-color: #4c5866;
```

`--error-color`, `--error-bg`: the heading and the background of the errors panel; **#c40233** and **#fdf3f5** by default.

```
--error-color: #c40233; --error-bg: #fdf3f5;
```

`--editor-font-family`, `--editor-font-size`, `--editor-line-height`, `--editor-font-color`, `--editor-height`: the source view of `<template is="msq-editor">`; an attribute that sets the same thing wins over your CSS.

```
--editor-font-size: 1em; --editor-line-height: 1.4em; --editor-font-color: #1f2d3a; --editor-height: 270px;
```

`--navigation-highlight-color`: the box that links a word to what it drew; **#f5cd79** by default.

```
--navigation-highlight-color: #f5cd79;
```

Result

- the rendered element in your colours; the score itself is coloured from the music, with the [colour styles](https://musemantiq.com/docs/language/colours).

Read next: [Showdown Extensions](https://musemantiq.com/docs/showdown/overview)
