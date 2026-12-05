# How Well It Reads

<nav is="docs-contents"></nav>

Recognition gives you a draft, not a finished score. This page says how good the draft is, measured, so you know what to expect and where to look.

## 1. How It Is Measured

`npm run omr:benchmark` reads every page of five sets, turns the MSQ it wrote into the notes it plays, and compares them with the notes printed:

1. **rondo**: three **phone photos** of a printed page of Clementi's Rondo, with pencil marks on them. The notes printed come from a MIDI of the piece.
2. **generated**: 24 pages MSQ drew itself, from its visual tests, so the notes printed are exactly known. They are dense with rare notation on purpose: every clef, double accidentals, 128th notes, stacked chords.
3. **generated-scan**: the same 24 pages as a scanner might give them: turned by 1°, a little blurred, grainy, saved as JPEG.
4. **visual**: every visual test MSQ has, 176 pages, drawn by MSQ. Most are about one thing MSQ draws, and many about things recognition doesn't read (similes, ghost notes, glissandos, notes moved between staves), so it reads them worse than the pages above: it's the set to find what to fix, not the one that says how well a score reads. `npm run omr:benchmark:draw-visual` draws them first.
5. **generated-text**: 10 more pages MSQ drew, with printed words: a song with lyrics, verses, tempo and metronome marks, instrument titles, and rests of several measures with their counts.

The number that matters is the **note error rate**: how many notes (each a pitch at a place in its measure) and bar lines you would have to add, delete or change, out of all the ones printed. The **pitch error rate** is the same for the pitches alone, in order, without their rhythm.

For the printed words, **words found** is how many of the words printed were read as the same word in the same role (title, instrument title, tempo mark, lyric or text label), and **words right** is how many of the words read are such words, so the rest is junk it made up. The words on the Rondo photos are written down by hand.

## 2. The Results

With the 2m detector, on one thread of a laptop:

| Set | Pages | Note error | Pitch error | MSQ that parses | Seconds a page |
| --- | --- | --- | --- | --- | --- |
| rondo (photos) | 3 | **4.8 %** | 4.0 % | 3 of 3 | 9.2 |
| generated | 24 | **9.5 %** | 8.5 % | 24 of 24 | 2.3 |
| generated-scan | 24 | **27.3 %** | 22.8 % | 24 of 24 | 2.7 |
| generated-scan, straightened | 24 | **12.1 %** | 10.2 % | 24 of 24 | 2.4 |
| generated-text | 10 | **0.5 %** | 0.6 % | 10 of 10 | 2.9 |
| visual (every visual test) | 176 | **23.7 %** | 16.2 % | 176 of 176 | 2.1 |

The seconds include reading the words, except for the straightened row, which was measured before words were read.

And the printed words:

| Set | Words printed | Words found | Words right |
| --- | --- | --- | --- |
| rondo (photos) | 19 | **52.6 %** | 100 % |
| generated (the one page with words) | 7 | **85.7 %** | 100 % |
| generated-text | 76 | **71.1 %** | 88.5 % |
| visual | 98 | **67.3 %** | 82.5 % |

On drawn pages most words are read: titles, instrument titles, tempo marks and lyrics. On the Rondo photos, the title, the opus line, the composer and his years are read, but the small italic words between the staves (*dolce*, *dim.*, *cresc.*) mostly aren't: the photos are small (a staff space of about 5 pixels), and enlarging them doesn't bring back letters that aren't there. The metronome mark of the first page, *♪ = 168*, is read, although its "=" is a blot there: the "=" and the number OCR read in the line stand in for what the pixels can't show. What is read is nearly always right, because a word it isn't sure of is left out rather than guessed.

Metronome marks are read whole: on a page of six, with a quarter, a half, a dotted quarter, an eighth, a whole and a sixteenth, with a tempo word and without, all 22 words and notes are read, in their measures, clean and scanned. One page of the set reads badly on purpose, and pulls its numbers down: `expression-metronome-mark`, MSQ's showcase of every note symbol a tempo mark can draw, in lists like *1 dotted, 1/2 with dot, …* with no "=". It is not a mark a score prints, so only 3 of its 18 words are read, and 5 bits of its lists are read as text labels. Without it, the set reads 51 of 58 printed words, 88 %.

The number over a rest of several measures is read too, on its own: the three on the drawn pages (4, 8 and 12) are all read, clean and scanned. A rest of N measures counts as N measures in the note error rate, so a count read wrong moves every note after it.

As you can see, a real page of piano music reads well: about one note in twenty needs correcting. And every page, however badly it is read, gives MSQ that parses and draws.

The visual set reads worse than the others because it has the rarest notation in it, one thing per page. Most of its error comes from what isn't read at all. Similes are the largest part: the detector finds no simile sign on the pages MSQ draws, and each simile counts as the measures it repeats. Without the ten simile pages, the set reads at 20.6 %. Then come three voices or more on a stave, ghost notes, and a chord repeated by a sign. What it does read, it mostly reads right: chords with a second, beamed groups and chords across two staves, treble clefs with an 8 or a 15, grace notes told apart only by their size, a note centred in its measure and a key changing inside a measure each read exactly on their pages.

## 3. Straightening and Light

The two `preprocess` steps were measured one at a time, before recognition filled every voice with rests and made the beams agree, so the column without them is a little worse than the results above; what each step does is the same:

| Set | none | `orientation` | `illumination` | both |
| --- | --- | --- | --- | --- |
| rondo (photos) | **7.6 %** | 10.6 % | 7.6 % | 10.6 % |
| generated-scan | 27.5 % | 14.9 % | 31.3 % | **12.1 %** |

A scan turned by 1° costs 16 points, and straightening wins them back. A photo is different: the detector copes with the degree or two a photo is turned by, and since a photo isn't turned evenly, straightening it by one angle helped one Rondo page (7.7 → 5.9 %) and made another much worse (13.0 → 23.6 %). So both steps are off by default: turn them on for a crooked scan, and try a photo without them first.

## 4. What It Reads Badly

From the generated pages, measure by measure, these are the places to look first:

1. **8va and 8vb signs** drawn in Bravura are not found, so the notes under them come out an octave off.
2. **Rare C clefs** (soprano, mezzo-soprano, baritone) are misread, and so is every note after them.
3. **Double sharps and double flats** are read as single ones. Quarter tones aren't read at all at the moment.
4. **Accidentals stacked beside a dense chord** are given to the wrong notes.
5. **64th and 128th notes** are read too long.
6. **Three or four voices on a stave**: the third and the fourth are folded into the second.
7. **Similes**, a chord repeated by a sign, and notes in parentheses, on the pages MSQ draws: their signs aren't found.
8. **Small words on a photo**, like *dolce* or *cresc.* between the staves, are often missed. Two words that touch are read as one. Page numbers aren't read, on purpose, and neither are fingerings on a photo as small as the Rondo's: they're about 4 pixels tall there. Measure numbers are read, but MSQ numbers a page's measures from 1, so a page that starts at measure 37 is listed with the places to check.

The larger detector, **28m** (see [Setup](/docs/omr/setup)), is meant to read small and crowded notation better. It's a network 14 times larger, and on one thread of a laptop it reads 8 to 9 times slower, and not better on the whole:

| Set | 2m | 28m | Seconds a page, 2m → 28m |
| --- | --- | --- | --- |
| rondo (photos) | **4.8 %** | 7.0 % | 9.2 → 71.9 |
| generated | 9.5 % | **8.8 %** | 2.3 → 21.2 |

Page by page it goes both ways: of the Rondo photos, the first reads better (3.7 → 2.2 %) and the second much worse (9.4 → 15.6 %); of the generated pages, it reads the time signatures, the voices and the broken spans that 2m misses, and misses ties into chords and tuplets that 2m reads. The repairs MSQ adds were made on what 2m reads, which may count for some of it. So 2m stays the default; `npm run omr:benchmark -- --size=28m` measures 28m on your machine.

## 5. Without WebAssembly

With `runtime: 'purejs'` (see [Setup](/docs/omr/setup)), the same networks run in plain JavaScript. On the first Rondo page it read the same notes as ONNX Runtime, 0 of 271 different, in **160 seconds** instead of 8. `npm run omr:compare-inference` checks that on your machine.

## 6. A Page It Reads Badly

If a page of printed music comes out much worse than this, it's very welcome as an issue at [github.com/Guseyn/MuSemantiQ](https://github.com/Guseyn/MuSemantiQ/issues). Attach the picture (only one you may share), the MSQ it wrote, and the `<page>.omr.json` that `msq omr --diagnostics` writes beside it: it has everything recognition found, with how sure it was of each thing.

Read next: [Browser app](/docs/examples/browser-app)
