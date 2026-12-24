# What MuSemantiQ is

<span is="e-primary">M</span>u<span is="e-primary">S</span>emanti<span is="e-primary">Q</span> (<span is="e-primary">M</span>usic <span is="e-primary">S</span>emantic <span is="e-primary">Q</span>uery) is a music engine and a toolkit that turns words into music. You write music as plain text in a language called **MSQ**, and MuSemantiQ engraves it as sheet music and plays it back. With the toolkit you can generate **SVG** and **MIDI** from your own code, in Node.js and in the browser, or right from the command line. You can put scores, players and editors into your web pages and markdown, and you can build your own programs on top of the language. It also comes with [dev tools](/docs/dev-tools/overview) for the work around the music: you can view and edit the glyphs of a music font, turn any SMuFL font into one MuSemantiQ can draw with, make a sound font for the player, and check what the tests draw and play against what they should.

Here is a very basic example:

```msq-editor opens-with=text
treble clef
c d e f g
```

That's it. Two lines, and you have a staff with five notes that you can see and hear.

## 1. What it is not

- It is not a score editor where you drag notes around with a mouse. There are no panels and no palettes. The text is the score, and the drawing always follows the text.

- It is also not an LLM that guesses what you meant. The parser reads the text by fixed rules, so the same text always gives the same page, byte for byte. Whatever it cannot read, it reports as an error on the line where it happened, instead of making something up. It's very important to let a user see their mistakes, so the engine never throws them away and never fixes them silently.

## 2. What comes out

From one piece of MSQ you can get:

| Output | What it is |
| --- | --- |
| **SVG** | the engraved score |
| **MIDI** | the performance, one continuous file for the whole document |
| **Page schema** | the parsed page as JSON: measures, staves, voices and units, everything the drawer and the MIDI engine read |
| **HTML highlights** | for advanced use, if you want to build your own editor for MSQ. It highlights the commands in the text.<br> It can also link them to the elements in the **SVG**, so in the editor you can `Cmd-click` (`Ctrl-click` on other systems) a note in the score to find the words that wrote it, and the other way round |

## 3. Who it is for

- Musicians who want easy access to their sheet music on any device
- Composers who would rather write in a state of flow than get lost among hundreds of buttons in conventional notation software
- Publishers and authors who want to make books for both print and the web from the same source
- Programmers in the music domain who want to build their own programs and tools on top of MSQ

## 4. What you get

1. **The API.** `src/api.js` is plain JavaScript modules that run in Node and in the browser: you set up the fonts, parse a page, and then generate SVG or MIDI from it. See [Low-Level API](/docs/api/overview).
1. **The CLI.** `npm run cli-app` turns a file, or a whole folder of files, into SVG and MIDI right from the command line. See [CLI](/docs/examples/cli).
1. **The web components.** `<template is="msq-svg">`, `<template is="msq-midi">`, `<template is="msq-svg-midi">` and `<template is="msq-editor">` turn MSQ written inside a page into a score, a player or an editor. Every example on this site is exactly that. You can read more about them in [Web Components](/docs/components/overview).
1. **Showdown extensions.** You can write fenced blocks in Markdown named **msq-svg**, **msq-midi**, **msq-svg-midi** and **msq-editor**, and the showdown library does the rest.
1. **Dev Tools.**
  - You can view and generate glyphs from any music font
  - You can plug in any SoundFont
  - You can add and check tests

It runs on Node 22 or newer and in modern browsers. There is no build step and there are no runtime npm dependencies. That's on purpose, and the next page explains why.

Read next: [Full setup](/docs/getting-started/full-setup)
