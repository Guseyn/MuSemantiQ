# How Well It Reads

<nav is="docs-contents"></nav>

Recognition gives you a draft, not a finished score. This page says how good the draft is, measured, so you know what to expect and where to look.

## 1. How It Is Measured

`npm run omr:benchmark` reads every page of three sets, turns the MSQ it wrote into the notes it plays, and compares them with the notes printed:

1. **rondo**: three **phone photos** of a printed page of Clementi's Rondo, with pencil marks on them. The notes printed come from a MIDI of the piece.
2. **generated**: 24 pages MSQ drew itself, from its visual tests, so the notes printed are exactly known. They are dense with rare notation on purpose: every clef, double accidentals, 128th notes, stacked chords.
3. **generated-scan**: the same 24 pages as a scanner might give them: turned by 1°, a little blurred, grainy, saved as JPEG.

The number that matters is the **note error rate**: how many notes (each a pitch at a place in its measure) and bar lines you would have to add, delete or change, out of all the ones printed. The **pitch error rate** is the same for the pitches alone, in order, without their rhythm.

## 2. The Results

With the 2m detector, on one thread of a laptop:

| Set | Pages | Note error | Pitch error | MSQ that parses | Seconds a page |
| --- | --- | --- | --- | --- | --- |
| rondo (photos) | 3 | **7.6 %** | 5.7 % | 3 of 3 | 7.5 |
| generated | 24 | **11.1 %** | 8.8 % | 24 of 24 | 2.2 |
| generated-scan | 24 | **27.5 %** | 22.8 % | 24 of 24 | 2.1 |
| generated-scan, straightened | 24 | **12.1 %** | 10.2 % | 24 of 24 | 2.4 |

As you can see, a real page of piano music reads well: about one note in thirteen needs correcting. And every page, however badly it is read, gives MSQ that parses and draws.

## 3. Straightening and Light

The two `preprocess` steps were measured one at a time:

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
6. **Grace notes on a sparse page** can be read as ordinary notes.
7. **Text** isn't read at the moment: titles, lyrics, tempo words and fingerings are left out.

The larger detector, **28m** (see [Setup](/docs/omr/setup)), is meant to read small and crowded notation better, and it is a network 14 times larger, so it is slower. It hasn't been measured here yet: `npm run omr:benchmark -- --size=28m` measures it on your machine.

## 5. Without WebAssembly

With `runtime: 'purejs'` (see [Setup](/docs/omr/setup)), the same networks run in plain JavaScript. On the first Rondo page it read the same notes as ONNX Runtime, 0 of 271 different, in **160 seconds** instead of 8. `npm run omr:compare-inference` checks that on your machine.

## 6. A Page It Reads Badly

If a page of printed music comes out much worse than this, it's very welcome as an issue at [github.com/Guseyn/MuSemantiQ](https://github.com/Guseyn/MuSemantiQ/issues). Attach the picture (only one you may share), the MSQ it wrote, and the `<page>.omr.json` that `msq omr --diagnostics` writes beside it: it has everything recognition found, with how sure it was of each thing.

Read next: [Web Components](/docs/components/overview)
