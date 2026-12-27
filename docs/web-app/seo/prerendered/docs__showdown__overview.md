# Showdown Extensions — MuSemantiQ docs

> Write sheet music in Markdown: showdown extensions that turn a code block into a score, a player or an editor.

# Showdown Extensions

## [](https://musemantiq.com/docs/showdown/overview#how-it-works)How It Works

1. If you name a code block after a web component, for example `msq-svg-midi`, it becomes that component. The music goes inside of it, and the words after the name become its attributes.
2. The music inside of a code block doesn't go through markdown at all. Otherwise markdown would break it: it would split it at empty lines, add `<br>` between lines, and turn lines that start with `-` or `#` into lists and headings. So the music gets into the element exactly as you wrote it.
3. The extensions don't import showdown. They are just plain objects that showdown calls, so you can use them with any copy of showdown, in the browser and in Node.js.
4. As a result, you get HTML with `<template is="msq-…">` elements in it. They are rendered only on a page with the [web components](https://musemantiq.com/docs/components/overview).
5. The extensions don't load fonts. `msqExtensions({ fontSources: 'myFonts' })` just adds `data-font-sources="myFonts"` to every element, except `<msq-midi>`, which doesn't need fonts. Fonts are loaded by `<msq-font-loader>` from its font config, with `data-font-sources-reference="myFonts"`. So both names must be the same.

Below is a diagram of how a markdown file becomes an HTML file:

1. The `lang` filter runs before showdown parses anything: it takes every **msq fence** out of the **markdown**, as written, and leaves a placeholder in its place.
2. **Showdown** converts everything else into HTML.
3. The `output` filter runs after it: it puts each fence back in place of its placeholder, as a `<template is="msq-…">` with the music inside and with the `data-font-sources` attribute set to the name you gave the extensions.
4. You get **HTML** with `<template is="msq-…">` in it, which draws on any page with the web components and a font loader of the same name.

## [](https://musemantiq.com/docs/showdown/overview#setup-and-a-full-example)Setup and a Full Example

Setup

First, download MuSemantiQ and EHTML next to your project. EHTML carries showdown as an ES module, so you don't need to download it separately:

```
# download MuSemantiQ as a zip
curl -L https://github.com/Guseyn/MuSemantiQ/archive/refs/heads/main.zip -o MuSemantiQ.zip
# unpack it
unzip MuSemantiQ.zip
# name the folder MuSemantiQ
mv MuSemantiQ-main MuSemantiQ
# download EHTML as a zip
curl -L https://github.com/Guseyn/EHTML/archive/refs/heads/master.zip -o EHTML.zip
# unpack it
unzip EHTML.zip
# name the folder EHTML
mv EHTML-master EHTML
```

Then copy the extensions and showdown into your project:

```
# go to your project
cd your-project
# make the folder for MSQ
mkdir msq
# copy the showdown extensions
rsync -a --delete ../MuSemantiQ/showdown-extensions/ msq/showdown-extensions
# copy showdown out of EHTML
rsync -a --delete ../EHTML/src/showdown/ showdown
```

Finally, mark the package as a module in your `package.json`, because the extensions are ES modules:

```
{
  "type": "module"
}
```

Full Example

```
// render.js
import fs from 'fs'
// showdown, copied out of EHTML
import * as showdown from './showdown/showdown.js'
// the four msq extensions
import msqExtensions from './msq/showdown-extensions/msqExtensions.js'

// a converter that turns msq fences into elements; 'myFonts' is only a name here,
// written on every element: the page that shows this HTML loads the fonts under it
const converter = new showdown.Converter({
  extensions: [ msqExtensions({ fontSources: 'myFonts' }) ]
})

// read the markdown
const markdown = fs.readFileSync('page.md', 'utf-8')
// convert it
const html = converter.makeHtml(markdown)

// write the HTML, and print it
fs.writeFileSync('page.html', html)
console.log(html)
```

Let's say, this is the markdown it reads, `page.md`:

```
 # A Short Piece

 Here it is:

 ```msq-svg-midi file-name=a-short-piece
 measure
 treble clef
 c d e f
 ```
```

Run the script:

```
# run the script from the root of your project
node render.js
```

As a result, you will get `page.html`, where the fence is now the element:

```
<h1 id="ashortpiece">A Short Piece</h1>
<p>Here it is:</p>
<template is="msq-svg-midi" data-font-sources="myFonts" data-file-name="a-short-piece">
measure
treble clef
c d e f
</template>
```

It draws on a page with the [web components](https://musemantiq.com/docs/components/overview), inside a font loader that registers the fonts under that same name, `myFonts`:

```
<!-- load the fonts under the name myFonts, then show the HTML from page.html -->
<template is="msq-font-loader" data-font-sources-reference="myFonts" data-font-config-src="/js/font-config.json">
  <template is="msq-svg-midi" data-font-sources="myFonts" data-file-name="a-short-piece">
  measure
  treble clef
  c d e f
  </template>
</template>
```

## [](https://musemantiq.com/docs/showdown/overview#extensions)Extensions

### [](https://musemantiq.com/docs/showdown/overview#1-msqextensions)1. msqExtensions

```
import msqExtensions from './msq/showdown-extensions/msqExtensions.js'

msqExtensions({ fontSources, ...attributes })
```

Purpose

All four extensions at once: `msq-svg`, `msq-midi`, `msq-svg-midi` and `msq-editor` fences all become their elements. Most pages want this one and nothing else.

Arguments

`fontSources`: the name a `<msq-font-loader>` registered its fonts under, written as the `data-font-sources` attribute on every element except `<msq-midi>`, which does not need fonts.

```
{ fontSources: 'myFonts' }
```

`...attributes`: any other default attribute of every element, named without `data-` and in camel case if you like.

```
{ fontSources: 'myFonts', soundFont: '/magenta-sound-font/FluidR3_GM' }
```

Returns

An array of showdown extensions:

- two per element: a `lang` one that takes the fences out before showdown parses anything, and an `output` one that puts the elements back after.

### [](https://musemantiq.com/docs/showdown/overview#2-msqsvg-msqmidi-msqsvgmidi-msqeditor)2. msqSvg, msqMidi, msqSvgMidi, msqEditor

```
import msqSvg from './msq/showdown-extensions/msqSvg.js'
import msqMidi from './msq/showdown-extensions/msqMidi.js'
import msqSvgMidi from './msq/showdown-extensions/msqSvgMidi.js'
import msqEditor from './msq/showdown-extensions/msqEditor.js'

msqSvg({ fontSources, ...attributes })
msqMidi({ ...attributes })
msqSvgMidi({ fontSources, ...attributes })
msqEditor({ fontSources, ...attributes })
```

Purpose

One element each, for a page that should turn only some fences into components and leave the rest alone.

Arguments

`fontSources`: the name a `<msq-font-loader>` registered its fonts under; `msqMidi` has none.

```
{ fontSources: 'myFonts' }
```

`...attributes`: any other default attribute of that element.

```
{ fontSources: 'myFonts', opensWith: 'text' }
```

Returns

An array of showdown extensions:

- the same `lang` and `output` pair as above, for that element only; a `msq-svg` fence is never mistaken for `msq-svg-midi`.

### [](https://musemantiq.com/docs/showdown/overview#3-the-fence)3. The Fence

```
 ```msq-editor opens-with=text file-name="a short piece" data-editor-height=320px
 measure
 treble clef
 c d e f
 ```
```

Purpose

How a component is written in markdown: the name of the element after the backticks, its attributes after the name, the music inside.

Parts

`msq-editor`: the name of the element; `msq-svg`, `msq-midi`, `msq-svg-midi` or `msq-editor`, and any other name is left to showdown as a plain code block.

```
msq-svg | msq-midi | msq-svg-midi | msq-editor
```

`opens-with=text`: an attribute, `key=value`, `key="value with spaces"` or a bare `key`, with `data-` added unless it is already there.

```
opens-with=text  →  data-opens-with="text"
```

The music: exactly what is between the fences, escaped for HTML and nothing else.

```
measure
treble clef
c d e f
```

Becomes

- one `<template is="…">` with the defaults of the extension, overridden by the attributes of the fence, and the music as its content.

Read next: [With EHTML](https://musemantiq.com/docs/ehtml/overview)
