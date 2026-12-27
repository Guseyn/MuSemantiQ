# MuSemantiQ — sheet music, written with words

> MuSemantiQ is a toolkit for writing sheet music with words. It engraves what you write as an SVG score and plays it back, the same way every time.

## You write the words. It writes the music.

## What you get

arrow_back

translate

01 / 07

### Language

One command a line, structured and readable. Every mistake is underlined where you made it and listed below, and the rest of the page is still drawn.

[Learn the language →](https://musemantiq.com/docs/language/first-notes)

msq-editor · first-page.msq

arrow_forward

## How it works

One small page, all the way through: words in, and a score, a performance and the editor’s colours out.

description

Words

palette

Custom styles

format_paint

Page styles

data_object

Page schema

piano

MIDI settings

highlight

Highlights buffer

image

SVG

music_note

MIDI

sticky_note_2

Comments

error

Errors

account_tree

Command map

lightbulb

Editor autocomplete

edit_note

Editor highlights

error

Errors

account_tree

Command map

## Powerful toolkit

The same engine, wherever you need it: in Node, in a browser worker, as elements in a page, in markdown, and on the command line.

Low-level API

API with worker

Web components

Showdown extensions

CLI

Dev tools

Plain JavaScript modules, in Node or anywhere else: set up the fonts once, parse a page, then make an SVG and a MIDI file from it. Every step in between is yours to read or change.

```
// render.js: a page of MSQ in, score.svg and score.mid out
import fs from 'node:fs'
import {
  setupFonts,
  generateIntermediateStructuresForSinglePage,
  generateStylesForSinglePage,
  generateSvgForSinglePage,
  generateMidiForSinglePage
} from '#msq/api.js'

// 1. Load the fonts, once. Node.js has built-in defaults;
//    a browser passes a font config.
const supportedFontSources = await setupFonts()

// 2. Parse the page. Mistakes come back in `errors`, never thrown.
const { pageSchema, customStyles, midiSettings, errors } =
  generateIntermediateStructuresForSinglePage({
    pageText: 'treble clef\nc d e f g'
  })

// 3. Merge the page's own styles with the loaded fonts.
const pageStyles = generateStylesForSinglePage({
  customStyles,
  supportedFontSources
})

// 4. Engrave, and perform.
const svg = generateSvgForSinglePage({ pageSchema, pageStyles })
const midi = generateMidiForSinglePage({ pageSchema, midiSettings })

fs.writeFileSync('score.svg', svg)
fs.writeFileSync('score.mid', midi.data)
```

`score.svg`

`score.mid`

menu_book [Low-level API →](https://musemantiq.com/docs/api/overview) [Full setup →](https://musemantiq.com/docs/getting-started/full-setup)

## Who it is for

- piano  Musicians Easy access to their sheet music on any device: a score is a few lines of text that every browser can draw and play.
- edit_note  Composers Write in a state of flow, instead of getting lost among the hundreds of elements in conventional notation software.
- menu_book  Publishers and authors The flexibility to create books for both print and the web, from the same source.
- code  Programmers A music domain to build programs and tools on, with every structure of the engine open to read and use.

## Unison, the desktop app

A desktop editor for sheet music, built on MuSemantiQ. You write the music in plain words, page by page, and Unison engraves it and plays it.

For macOS, Windows and Linux.

[Get Unison](https://unisonofficial.com/)

Unison

## Links
