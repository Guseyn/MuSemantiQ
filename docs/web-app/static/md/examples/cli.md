# CLI

<nav is="docs-contents"></nav>

The CLI turns MSQ text into files: SVG scores, a MIDI file, the page schema and the highlighted source. It needs Node **22** or newer, and nothing else.

## 1. Running

Run it from the root of the repository:

```sh
# with npm, the flags go after --
npm run cli-app -- --input score.txt --out build --svg --midi
```

Or directly:

```sh
node cli-app/msq.js --input score.txt --out build --svg --midi
```

With no flags, in a terminal, it asks you a few questions instead:

1. What to generate: **SVG**, **MIDI**, or **SVG and MIDI**; or **MSQ, from pictures of sheet music**, which goes on to the questions in section 7, Reading Pictures of Music.
2. Where the text is: in a file or a folder, or pasted.
3. The path, or the text itself. Pasted text ends with **Ctrl + D** on a new line.
4. The font config, only when it engraves. **Enter** uses the built-in fonts.
5. Where to write. **Enter** uses the current folder.

## 2. Examples

A score and a performance from one file:

```sh
node cli-app/msq.js --input score.txt --out build --svg --midi
```

Every page of a folder, and the page schema:

```sh
node cli-app/msq.js --input pages/ --out build --svg --page-schema
```

Only the performance, from the text itself:

```sh
node cli-app/msq.js --text 'measure
treble clef
c d e f' --midi --out build
```

Only the performance, from a pipe:

```sh
cat score.txt | node cli-app/msq.js --midi --out build
```

## 3. Flags

| Flag | Default | What it does |
| --- | --- | --- |
| `-i`, `--input <path>` | | A file, or a folder with one file per page |
| `-t`, `--text <string>` | | The MSQ text itself |
| `--svg` | on, if no format is given | One SVG per page |
| `--midi` | off | One MIDI file for the whole text |
| `--page-schema` | off | The page schemas, as JSON |
| `--highlights` | off | The highlighted source, as HTML |
| `-o`, `--out <path>` | the current folder | Where to write |
| `--name <basename>` | the name of the input, or **score** | The name of the files |
| `-f`, `--fonts <file>` | the built-in fonts | A font config file |
| `--page-delimiter <line>` | `====next page====` | The line between pages |
| `-q`, `--quiet` | off | Print only problems |
| `--no-color` | off | Accepted, but it changes nothing at the moment; set `NO_COLOR` instead |
| `-h`, `--help` | | Print the usage |
| `-v`, `--version` | | Print the version |

- With neither `--input` nor `--text`, the text is read from standard input.
- You can't give both `--input` and `--text`.
- A flag with a value can be written as `--out build` or `--out=build`.

## 4. Pages and Files

- In one file, pages are separated by the line `====next page====`, or by your own line from `--page-delimiter`.
- In a folder, every `.txt` and `.msq` file is a page, in natural order: `page-2` comes before `page-10`.
- One page gives `<name>.svg`. Several pages give `<name>.page-1.svg`, `<name>.page-2.svg`, and so on.
- Pages from a folder keep the names of their files: `intro.txt` becomes `intro.svg`.
- MIDI is always one file, `<name>.mid`, because the music doesn't stop at the end of a page.
- `--page-schema` gives `<name>.schema.json`, and `--highlights` gives `<name>.highlights.html`.

For example, a file with two pages gives:

```
build/score.page-1.svg
build/score.page-2.svg
build/score.mid
```

## 5. Fonts

- Without `--fonts`, you get **Bravura** and **Leland** for music, **Noto Serif** and **Noto Sans** for text, and **Gentium Plus** and **Gothic A1** for chord letters.
- A font config file replaces a whole category at a time, so a file with only `music` in it keeps the built-in text and chord-letter fonts.
- Paths in it are relative to the file itself.
- A MIDI-only run doesn't load fonts at all, so it's faster.

```json
{
  "music": {
    "leland": {
      "font": "./fonts/Leland.otf",
      "js": "#msq/drawer/font/music-js/leland.js"
    }
  }
}
```

## 6. Exit Codes

The files are always written from everything the parser could read, and the mistakes are printed with their line numbers.

| Code | What it means |
| --- | --- |
| `0` | Done |
| `1` | Done, but the music has mistakes |
| `2` | Wrong flags, or a question was needed without a terminal |
| `3` | A file could not be read or written, or the fonts failed to load |
| `130` | Cancelled with **Ctrl + C** |

<docs-feature data-feature="omr">

## 7. Reading Pictures of Music

`msq omr` reads pictures of printed music, PNG or JPEG, one page each, and writes a MSQ file per page. It needs the models first, from `npm run omr:fetch-models` (see [Setup](/docs/omr/setup)):

```bash
npm run cli-app -- omr scans/1.png scans/2.png scans/3.png --out build --name sonata --all-pages
```

And as a result you get `build/sonata-page-01.msq` to `build/sonata-page-03.msq`, and `build/sonata.msq` with all three pages. Each page starts with a comment that lists the places to check.

| Flag | What it does |
| --- | --- |
| `-o`, `--out <folder>` | where to write; the current folder by default |
| `--name <basename>` | the files are `<basename>-page-01.msq`…; the first picture's name by default |
| `--all-pages` | also `<basename>.msq`, every page in one text |
| `--diagnostics` | also `<basename>-page-01.omr.json`…, what was read on each page and how sure it was |
| `--no-text` | don't read the printed words (titles, tempo marks, lyrics), which saves about a second a page |
| `--photo` | straighten the page and even out the light first: for a crooked scan, or a page on its side (a photo usually reads better without it, see [How Well It Reads](/docs/omr/accuracy)) |
| `--model <2m\|28m>` | the detector; **2m** by default |
| `--models <folder>` | where the models are; `src/omr/model` by default |
| `-q`, `--quiet` | only report problems |

With no pictures, in a terminal, `msq omr` asks you instead:

```bash
npm run cli-app -- omr
```

1. The picture of the page, or a folder of pages (its PNG and JPEG files, by name, so `page-2` comes before `page-10`). After a picture it asks for another page; **Enter** alone reads the pages so far.
2. Which detector, **2m** or **28m**, only when you downloaded 28m.
3. Whether the page is crooked or unevenly lit, which is `--photo`.
4. Whether to read the printed words too, which `--no-text` turns off.
5. Which files: a file for each page; also all the pages in one file; also what was read and how sure.
6. The name of the files. **Enter** keeps the first picture's name.
7. Where to write. **Enter** uses the current folder.

`--models` and `--quiet` given with it are kept.

A PDF is not read here, because Node.js has no canvas to draw its pages on: save its pages as images first. `msq omr --help` lists the flags too.

</docs-feature>

Read next: [SMuFL to music-js font](/docs/tools/smufl-font-generator)
