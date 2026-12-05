# Sheet Music Recognition

<nav is="docs-contents"></nav>

Sheet music recognition (OMR) reads a picture of **printed** music and writes it as MSQ, so a score you already have on paper doesn't have to be typed again. You get a draft that sounds and looks like the page, with the places to check listed at the top, and you correct it instead of typing it.

## 1. What It Reads

It reads the music:

- notes, rests and chords, with their durations, dots and tuplets;
- clefs, key signatures and time signatures, and where they change, inside a measure too; treble clefs with an 8 or a 15 above or below;
- bar lines, repeats and voltas;
- ties, slurs, hairpins, octave signs and pedal marks;
- articulations, dynamics (each on the note nearest to it, even when it isn't printed right under one), grace notes (also when they are told apart only by their size) and arpeggios;
- a note centred in its measure, over another voice's notes;
- several voices on a stave, several staves of a part, and the braces and brackets that join them;
- chords printed across two staves with one stem, written as one chord with the notes of the other stave `on next stave` or `on previous stave`, and chords with a second in them, whose heads sit on both sides of the stem;
- beamed groups that cross to the other stave, each note on the stave it's printed on, with its value and in its time, written as one group with the other stave's notes `on next stave` or `on previous stave`. The notes at the ends of such a beam can be left out of the group, and a very long beam (a whole measure of sixteenths, say) isn't found at all.

It doesn't read a third or a fourth voice on a stave yet: they are folded into the second. Similes, a chord repeated by a sign, and notes in parentheses aren't read either: on the pages MSQ draws, the detector doesn't find their signs.

And it reads the printed words:

- the title, the subtitle, and the lines at the sides (the composer, the poet), each with its lines as printed, the years under a name too;
- the instrument titles at the left of each system;
- tempo marks, like *Allegro* or *Meno mosso*, and metronome marks, like *Allegro (♩ = 132)*, which the player then plays at;
- lyrics, every verse, with the dashes between syllables;
- words by the notes, like *dolce*, *cresc.* or *poco a poco*, as text labels;
- the number over a rest of several measures;
- measure numbers, which MSQ then draws itself, over the first measure of each line or over all of them, above or below;
- fingerings, the digits over or under the notes one by one, as `with text "3" above` on their notes, and not as tuplets: a row of three digits or more, over the notes of a sequence or over every other note, is fingerings, also on a page too small to read the digits;
- a *Ped.* the symbol detector missed, read as a word: it's written as a pedal, not as text.

Words are read by a second program, an OCR (optical character recognition), which turns the letters on a picture into text. Then each word is placed by where it is on the page: the tallest line in the middle at the top is the title, words in a row under the notes are lyrics, and so on. Page numbers and pencil notes are left out on purpose, and so are fingerings on a small picture, where they're only a few pixels tall.

It doesn't read handwriting, because the models it uses were trained on printed music only. It also doesn't copy how the page was engraved: the music is drawn the way MSQ draws it. What it keeps is the lines, since **a system on the paper is a line in MSQ**, so the text lines up with the page you correct it from, and the proportions of the page: how wide a line is, how far apart the staves are, and how big the headings are, written as styles at the top of the MSQ ([see the API](/docs/omr/api)).

Where the picture says less than MSQ needs, it writes what an engraver would:

- each voice is filled with rests to the length of the measure, wherever it skips time, so the voices of a stave stay in line; on a stave with two voices, the rests of the first are drawn high and those of the second low;
- the beams read on each note are made to agree with each other, a beam never runs past a measure, and the stems of a beamed group all point the same way;
- staccatos, accents and tenutos go by the note head, away from the stem; with two voices, each voice keeps its marks on its own side.

## 2. What It Takes

| Input | Where |
| --- | --- |
| PNG, JPEG | Node.js and the browser |
| a photo from a phone | the same; it's turned upright by its EXIF data (see [API](/docs/omr/api) for when to straighten it) |
| PDF | the browser, where pdf.js draws its pages; in Node.js, give the pages as pictures |
| `ImageBitmap`, `Blob`, `File` | the browser |

A scan at 300 dpi or a photo taken straight on, in even light, works best. A page photographed at an angle, bent, or in a shadow is read worse: the page is straightened and its light evened out, but a curved page isn't flattened at the moment.

## 3. How It Works

Let's take a look at what happens to a page:

1. The picture is decoded to gray, and (for photos) straightened and evenly lit.
2. A **symbol detector**, a neural network, finds every symbol on the page: note heads, stems, beams, rests, clefs, accidentals and the rest, 270 kinds in all.
3. The **front end** finds the staves, the systems and the bars from those symbols.
4. An **evidence model**, a second network, reads every symbol again, this time with the whole system around it, and says how sure it is of each one.
5. A **decoder** works out the meter, the rhythm of each voice, the accidentals, ties and slurs. The result is called a **reading**.
6. The music is erased from the page, and an **OCR** reads the words that are left. Each word is placed by where it is against the staves and the notes, into the reading too.
7. The reading becomes a **page schema**, the same structure the MSQ parser builds, and the page schema is written as **MSQ text**.

```mermaid
flowchart LR
  picture@{ icon: "material:image", label: "picture", pos: "b", h: 36, w: 36 }
  symbols@{ icon: "material:center-focus-strong", label: "symbols", pos: "b", h: 36, w: 36 }
  staves@{ icon: "material:view-headline", label: "staves, systems, bars", pos: "b", h: 36, w: 36 }
  evidence@{ icon: "material:fact-check", label: "evidence", pos: "b", h: 36, w: 36 }
  words@{ icon: "material:text-fields", label: "words", pos: "b", h: 36, w: 36 }
  reading@{ icon: "material:data-object", label: "reading", pos: "b", h: 36, w: 36 }
  pageSchema@{ icon: "material:account-tree", label: "pageSchema", pos: "b", h: 36, w: 36 }
  msq@{ icon: "material:description", label: "MSQ text", pos: "b", h: 36, w: 36 }
  picture e1@--> symbols
  symbols e2@--> staves
  staves e3@--> evidence
  evidence e4@--> reading
  staves e7@--> words
  words e8@--> reading
  reading e5@--> pageSchema
  pageSchema e6@--> msq
  e1@{ animation: fast }
  e2@{ animation: fast }
  e3@{ animation: fast }
  e4@{ animation: fast }
  e5@{ animation: fast }
  e6@{ animation: fast }
  e7@{ animation: fast }
  e8@{ animation: fast }
  %% the docs' primary colour, for every icon and arrow
  classDef default stroke:#EE5253
  linkStyle default stroke:#EE5253
```

The networks and the decoder come from **[copisteria](https://github.com/kobimusic/copisteria)** and its **copista** models ([2m](https://huggingface.co/kobimusic/copista-2m), [28m](https://huggingface.co/kobimusic/copista-28m)) by [KobiMusic](https://kobi.music), through **[MusicOCR](https://github.com/pauldubois98/OpticalMusicRecognition)** by the MusicOCR authors, its port to JavaScript, whose ONNX exports of the models ([musicocr-models](https://huggingface.co/pauldubois98/musicocr-models)) are what we download. Thanks to both: the hard part, reading music, is their work. The words are read by **[Tesseract](https://github.com/tesseract-ocr/tesseract)**, in its WebAssembly build from **[tesseract.js](https://github.com/naptha/tesseract.js)**, with its English model from [tessdata_best](https://github.com/tesseract-ocr/tessdata_best). Everything runs on your machine, in Node.js or in the browser: no page is sent anywhere.

## 4. The Places to Check

Recognition is never sure of everything, so the MSQ it writes starts with a comment:

```text
comment: "
omr: check these places
line 2, measure 3, stave 1, voice 1, unit 5: the duration (0.39)
line 2, measure 3, stave 1, voice 1, unit 7: rests of 1/16 of a quarter were added to fill the measure
line 3, measure 1, stave 1, voice 1: the voice is shorter than the measure by 1/12 of a quarter
"
```

Each line says where, the way MSQ counts: the line, the measure in that line, the stave, the voice and the unit, all from **1**. There are two kinds of lines:

1. **Something it wasn't sure of**, with what (that the symbol is there, which symbol, its duration, its pitch, its voice, where it starts) and how sure it was, from **0** to **1**. Below **0.6** by default.
2. **Something it repaired** so that the MSQ is correct: a voice that didn't fill its measure, a slur without an end, a clef MSQ has no name for. It says what it did.

It's important to mention that recognition never stops on a page it can't make sense of: whatever it can't write is repaired where it is and listed there, so you always get MSQ that parses. To correct the page, open it in the editor next to the picture, go through the list, and delete the comment when you are done. On a web page, [`<template is="msq-omr">`](/docs/omr/components#2-template-ismsq-omr) does exactly that: it shows the picture and an editor with what was read, one at a time or side by side.

## 5. Where to Start

1. [Setup](/docs/omr/setup): download the models, and load them with `setupOmrModels`.
2. [API](/docs/omr/api): a picture, several pages, a PDF, or a folder of files.
3. [In a Worker](/docs/omr/worker): in the browser, without freezing the page.
4. [How Well It Reads](/docs/omr/accuracy): what to expect, measured.

Or from the command line, with `msq omr` (see [CLI](/docs/examples/cli)).

Read next: [Setup](/docs/omr/setup)
