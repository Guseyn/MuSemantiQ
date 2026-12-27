# Worker — MuSemantiQ docs

> Render sheet music in a Web Worker, so the page does not freeze: how to create the worker, load the fonts, and which messages to send.

# Worker

## [](https://musemantiq.com/docs/worker/overview#how-it-works)How It Works

If you use MuSemantiQ in the browser, this is the recommended way. Here is why, and how it works:

1. The worker runs in a separate thread, so the page doesn't freeze while fonts are loading and scores are rendering.
2. The page and the worker talk to each other only with messages. Each message is an object with a `name`, an `id` and its own fields. The worker replies with the same `id` and with `status: 'ok'`, or with an `error` if something went wrong. If the worker doesn't know the `name`, it doesn't reply at all.
3. You load fonts only once, with the `fonts.setup` message, and you give them a name. Then you just use this name in other messages.
4. Inside, the worker uses the same [Low-Level API](https://musemantiq.com/docs/api/overview#how-it-works), so you don't need to load the engine on the page at all.

Here is how the page and the worker talk to each other:

1. The page sends the **font config** with the `fonts.setup` message, and the worker loads the fonts and keeps them as **supported font sources**, under the name the page picked.
2. The page sends the **MSQ text** with one of the messages that generate a score, together with that name.
3. The worker runs the **low-level API** on the text with those fonts.
4. The worker sends back **SVG**, **MIDI**, or both.

## [](https://musemantiq.com/docs/worker/overview#setup-and-a-full-example)Setup and a Full Example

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

Then generate the worker. A module worker doesn't get an import map, so the script copies the whole `src` and rewrites every `#msq/…` import to a relative path for you:

```
# go to your project
cd your-project
# make the folder for MSQ in your static js folder
mkdir -p static/js/msq
# generate the worker: src, with every #msq/… import made relative
node ../MuSemantiQ/scripts/create-msq-worker.js -o static/js/msq/worker
```

The worker carries the fonts too, under `drawer/font/`. The `.otf` and `.ttf` files are copied next to the glyph tables:

```
# the fonts come with the worker, under drawer/font/ (the .otf/.ttf files are copied too)
```

Full Example

```
<!-- static/index.html -->
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>A Short Piece</title>
  </head>
  <body>
    <!-- where the score goes -->
    <div id="score"></div>
    <!-- the MIDI, as a download -->
    <a id="midi" download="score.mid">Download MIDI</a>
    <!-- what the parser could not use -->
    <ul id="errors"></ul>

    <script type="module">
      // start the worker
      const worker = new Worker('/js/msq/worker/worker.js', { type: 'module' })

      // send one message, and wait for the reply with the same id
      function request(name, payload) {
        const id = crypto.randomUUID()
        return new Promise((resolve, reject) => {
          const onMessage = (event) => {
            if (event.data.id !== id) {
              return
            }
            worker.removeEventListener('message', onMessage)
            if (event.data.status === 'ok') {
              resolve(event.data)
            } else {
              reject(new Error(event.data.error))
            }
          }
          worker.addEventListener('message', onMessage)
          worker.postMessage({ id, name, ...payload })
        })
      }

      // load the fonts into the worker, under the name myFonts
      await request('fonts.setup', {
        fontSourcesReference: 'myFonts',
        fontConfig: {
          'chord-letters': {
            'gentium plus': '/js/msq/worker/drawer/font/chord-letters/GentiumPlus-Regular.ttf'
          },
          'text': {
            'noto-serif': {
              'regular': '/js/msq/worker/drawer/font/text/NotoSerif-Regular.ttf',
              'bold': '/js/msq/worker/drawer/font/text/NotoSerif-Bold.ttf'
            }
          },
          'music': {
            'bravura': {
              'font': '/js/msq/worker/drawer/font/music/Bravura.otf',
              'js': '/js/msq/worker/drawer/font/music-js/bravura.js'
            }
          }
        }
      })

      // engrave and perform one page with those fonts
      const { svg, midiDataSrc, errors } = await request('svg.midi.generate', {
        fontSourcesReference: 'myFonts',
        inputText: `
          title is "A Short Piece"

          measure
          treble clef
          c d e f
        `
      })

      // show the score, link the MIDI and list the errors
      document.querySelector('#score').innerHTML = svg
      document.querySelector('#midi').href = midiDataSrc
      for (const error of errors) {
        const item = document.createElement('li')
        item.textContent = error
        document.querySelector('#errors').appendChild(item)
      }
    </script>
  </body>
</html>
```

Serve `static/` with any static server, and open http://localhost:8080:

```
# serve static/ on port 8080; npx fetches http-server the first time
npx http-server static -p 8080
```

And the page shows the score, offers the MIDI file as a download, and lists the lines the parser couldn't use, if there are any.

## [](https://musemantiq.com/docs/worker/overview#messages)Messages

### [](https://musemantiq.com/docs/worker/overview#1-fontssetup)1. fonts.setup

```
worker.postMessage({ id, name: 'fonts.setup', fontConfig, fontSourcesReference })
```

Purpose

Loads the fonts once, inside the worker, and keeps them under a name that every later message refers to. A name can be registered only once, and the fonts stay until the page is closed.

Fields

`id`: any string that is unique among the messages waiting for a reply.

```
crypto.randomUUID()
```

`fontConfig`: the fonts by name, as in [setupFonts](https://musemantiq.com/docs/api/overview#1-setupfonts), with every entry a URL and all three categories given.

```
{
  'chord-letters': { 'gentium plus': '/js/msq/worker/drawer/font/chord-letters/GentiumPlus-Regular.ttf' },
  'text': { 'noto-serif': { regular: '/js/msq/worker/drawer/font/text/NotoSerif-Regular.ttf', bold: '/js/msq/worker/drawer/font/text/NotoSerif-Bold.ttf' } },
  'music': { 'bravura': { font: '/js/msq/worker/drawer/font/music/Bravura.otf', js: '/js/msq/worker/drawer/font/music-js/bravura.js' } }
}
```

`fontSourcesReference`: the name the fonts are kept under.

```
'myFonts'
```

Reply

- `id`: the id of the message.
- `status`: **ok** once every font has loaded.
- `error`, instead of `status`: why not, for example `Font sources are already registered under reference (myFonts)`.

### [](https://musemantiq.com/docs/worker/overview#2-svggenerate)2. svg.generate

```
worker.postMessage({ id, name: 'svg.generate', fontSourcesReference, inputText })
```

Purpose

Parses and engraves one page. Nothing is played, and sometimes this is exactly what you want.

Fields

`fontSourcesReference`: the name a `fonts.setup` message registered the fonts under.

```
'myFonts'
```

`inputText`: the MSQ text of one page; every line is parsed as it is, indented or not.

```
'measure\ntreble clef\nc d e f'
```

Reply

- `svg`: the score, as SVG markup.
- `svgDataSrc`: the same score as a `data:image/svg+xml;base64,…` URL, for an `<img>` or a download link.
- `errors`: one string per line the parser could not use; the score is drawn from the rest.

### [](https://musemantiq.com/docs/worker/overview#3-midigenerate)3. midi.generate

```
worker.postMessage({ id, name: 'midi.generate', inputText })
```

Purpose

Parses and plays one page. It's the only message that needs no fonts, so it takes no reference, and you can send it even before the `fonts.setup` message.

Fields

`inputText`: the MSQ text of one page.

```
'default tempo is "1/4 = 96"\nmeasure\ntreble clef\nc d e f'
```

Reply

- `midiDataSrc`: the MIDI file as a base64 data URL, which a player or a download link can take as it is.
- `errors`: one string per line the parser could not use.

### [](https://musemantiq.com/docs/worker/overview#4-svgmidigenerate)4. svg.midi.generate

```
worker.postMessage({ id, name: 'svg.midi.generate', fontSourcesReference, inputText })
```

Purpose

Engraves and plays one page from a single parse, and links the two, so the score can follow its own playback.

Fields

`fontSourcesReference`: the name a `fonts.setup` message registered the fonts under.

```
'myFonts'
```

`inputText`: the MSQ text of one page.

```
'measure\ntreble clef\nc d e f'
```

Reply

- `svg`: the score, as SVG markup, with a `ref-ids` attribute on every drawn element.
- `svgDataSrc`: the same score as a base64 data URL.
- `midiDataSrc`: the MIDI file as a base64 data URL.
- `timeStampsMappedWithRefsOn`: for each moment in seconds, the ref ids that start sounding then, and for how long.
- `refsOnMappedWithTimeStamps`: for each ref id, the moment it starts, under page index **0**.
- `customStyles`: the style commands of the page, as written, for example to read its colours.
- `errors`: one string per line the parser could not use.

### [](https://musemantiq.com/docs/worker/overview#5-svgmiditextgenerate)5. svg.midi.text.generate

```
worker.postMessage({ id, name: 'svg.midi.text.generate', fontSourcesReference, inputText })
```

Purpose

Everything the `svg.midi.generate` message does, plus the source text highlighted with the same ref ids, so the text, the score and the playback all point at each other. This is what the editor sends.

Fields

`fontSourcesReference`: the name a `fonts.setup` message registered the fonts under.

```
'myFonts'
```

`inputText`: the MSQ text of one page.

```
'measure\ntreble clef\nc d e f'
```

Reply

- `svg`, `svgDataSrc`, `midiDataSrc`, `timeStampsMappedWithRefsOn`, `refsOnMappedWithTimeStamps`, `customStyles`, `errors`: the same as in the `svg.midi.generate` message.
- `highlightsHtmlBuffer`: the source as an array of HTML fragments, every token in a `<span>` with a `ref-id`; `join('')` it before use.

### [](https://musemantiq.com/docs/worker/overview#6-pagessvgmiditextgenerate)6. pages.svg.midi.text.generate

```
worker.postMessage({ id, name: 'pages.svg.midi.text.generate', fontSourcesReference, pagesText })
```

Purpose

The same as the `svg.midi.text.generate` message, but for all pages of a document at once. Each page gets its own score and its own MIDI, and the document also gets one MIDI with all pages, played one after another. An editor with pages sends this.

Fields

`fontSourcesReference`: the name a `fonts.setup` message registered the fonts under.

```
'myFonts'
```

`pagesText`: the MSQ text of each page, in order.

```
[ 'measure\ntreble clef\nc d e f', 'measure\ntreble clef\ng a b c5' ]
```

Reply

- `pages`: one object per page, with the same fields as the reply to the `svg.midi.text.generate` message.
- `midiDataSrcForAllPages`: one MIDI file with all pages, as a base64 data URL.

### [](https://musemantiq.com/docs/worker/overview#7-glyphtrace)7. glyph.trace

```
worker.postMessage({ id, name: 'glyph.trace', fontSourcesReference, musicFontName, characters, musicFontSourceSize, intervalBetweenStaveLines })
```

Purpose

Traces characters of a loaded music font into path points. The font viewer in the dev tools uses it. You probably won't need it, but it's there.

Fields

`fontSourcesReference`: the name a `fonts.setup` message registered the fonts under.

```
'myFonts'
```

`musicFontName`: a music font loaded under that name.

```
'bravura'
```

`characters`: the characters to trace, usually SMuFL code points.

```
''
```

`musicFontSourceSize`: the font size in intervals between stave lines; the engine uses **4**.

```
4
```

`intervalBetweenStaveLines`: the interval between stave lines, in SVG units.

```
8.5
```

Reply

- `points`: the outline as a flat list of SVG path commands and their coordinates, moved to the top left corner.
- `missingCharacters`: the characters the font does not have; when there are any, `points` is empty.

Read next: [Web Components](https://musemantiq.com/docs/components/overview)
