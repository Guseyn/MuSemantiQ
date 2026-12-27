# What MuSemantiQ is — MuSemantiQ docs

> MuSemantiQ turns words into sheet music. See what the toolkit can do, who it is for, and what you get: SVG scores, MIDI, players and editors.

# What MuSemantiQ is

MuSemantiQ (Music Semantic Query) is a music engine and a toolkit that turns words into music. You write music as plain text in a language called **MSQ**, and MuSemantiQ engraves it as sheet music and plays it back.

With the toolkit you can:

- generate **SVG** and **MIDI** in Node.js, in the browser or from the command line
- put scores, players and editors into your web pages and markdown
- build your own programs on top of the language
- use the [dev tools](https://musemantiq.com/docs/dev-tools/overview) to edit music fonts, make sound fonts and check the tests

Here is a very basic example:

That's it. Two lines, and you have a staff with five notes that you can see and hear.

## [](https://musemantiq.com/docs/getting-started/what-it-is#1-what-it-is-not)1. What it is not

- It is not a score editor where you drag notes around with a mouse. There are no panels and no palettes. The text is the score, and the drawing always follows the text.
- It is also not an LLM that guesses what you meant. The parser reads the text by fixed rules, so the same text always gives the same page, byte for byte. Whatever it cannot read, it reports as an error on the line where it happened, instead of making something up. It's very important to let a user see their mistakes, so the engine never throws them away and never fixes them silently.

## [](https://musemantiq.com/docs/getting-started/what-it-is#2-what-comes-out)2. What comes out

From one piece of MSQ you can get:

| Output | What it is |
| **SVG** | the engraved score |
| **MIDI** | the performance, one continuous file for the whole document |
| **Page schema** | the parsed page as JSON: measures, staves, voices and units, everything the drawer and the MIDI engine read |
| **HTML highlights** | for advanced use, if you want to build your own editor for MSQ. It highlights the commands in the text.
 It can also link them to the elements in the **SVG**, so in the editor you can `Cmd-click` (`Ctrl-click` on other systems) a note in the score to find the words that wrote it, and the other way round |

## [](https://musemantiq.com/docs/getting-started/what-it-is#3-who-it-is-for)3. Who it is for

- Musicians who want easy access to their sheet music on any device
- Composers who would rather write in a state of flow than get lost among hundreds of buttons in conventional notation software
- Publishers and authors who want to make books for both print and the web from the same source
- Programmers in the music domain who want to build their own programs and tools on top of MSQ

## [](https://musemantiq.com/docs/getting-started/what-it-is#4-what-you-get)4. What you get

1. **The API.** `src/api.js` is plain JavaScript modules that run in Node and in the browser: you set up the fonts, parse a page, and then generate SVG or MIDI from it. See [Low-Level API](https://musemantiq.com/docs/api/overview).
2. **The CLI.** `npm run cli-app` turns a file, or a whole folder of files, into SVG and MIDI right from the command line. See [CLI](https://musemantiq.com/docs/examples/cli).
3. **The web components.** `<template is="msq-svg">`, `<template is="msq-midi">`, `<template is="msq-svg-midi">` and `<template is="msq-editor">` turn MSQ written inside a page into a score, a player or an editor. Every example on this site is exactly that. You can read more about them in [Web Components](https://musemantiq.com/docs/components/overview).
4. **Showdown extensions.** You can write fenced blocks in Markdown named **msq-svg**, **msq-midi**, **msq-svg-midi** and **msq-editor**, and the showdown library does the rest.
5. **Dev Tools.** You can view and generate glyphs from any music font You can plug in any SoundFont You can add and check tests

It runs on Node 22 or newer and in modern browsers. There is no build step and there are no runtime npm dependencies. That's on purpose, and the next page explains why.

Read next: [Full setup](https://musemantiq.com/docs/getting-started/full-setup)
