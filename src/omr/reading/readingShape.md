# The reading: what recognition hands to the mapper

The contract between the two halves of `src/omr/`. Everything before it — image
decoding, the detector, the front end, the evidence model, the rhythm decoder —
ends in one **reading** per page. Everything after it — `pageSchema/`, the
serializer — starts from one. Neither side needs to know how the other works.

A reading is plain JSON: no classes, no `Map`, no fractions as objects. It is
what `diagnostics.reading` returns, what `<page>.omr.json` holds, and what the
mapper's golden fixtures in `test/omr-tests/readings/` are written in.

**Version 1.** `readingVersion` is `1`. Any change that a reading of version 1
would not survive — a field renamed, removed, or given another meaning — makes
it `2`, and the mapper says which versions it reads.

## Where it comes from

The recognizer is an adaptation of MusicOCR's JavaScript port of copisteria
(see `src/omr/omrModelSources.js` for the pinned commits). Its writer,
`writeTree` in `write.js`, does all of the decoding — the meter, a per-voice
rhythm Viterbi, accidentals, ties, slurs, beams — into an in-memory tree
called `built`, and only then turns that tree into MusicXML.

The reading is taken **from `built`, at the point where MusicXML would start**
(after `attach()` and the measure-length `chop()`). Everything the reader
decided is in it; nothing MusicXML-specific (divisions, `<forward>`, part ids)
is. `createReading` (M5) is the function that does this, and the upstream
dumps in `test/omr-tests/upstream/` are `built` at that same point, so it can
be checked against them.

## The shape

```js
{
  readingVersion: 1,
  source: {
    image: 'page-03.png',       // a name for diagnostics, or null
    width: 2480, height: 3508,  // of the image as given, in pixels
    imgsz: 1920,                 // the size the detector saw it at
    detector: '2m', fingeringFilter: true
  },
  models: {                      // from src/omr/model/onnx/manifest.json
    repository: 'pauldubois98/musicocr-models',
    revision: '049d45cf…',
    detector: '2m'
  },

  parts: [ { staveCount: 2 } ],               // instruments, top to bottom
  groups: [ { firstPart: 0, lastPart: 1, symbol: 'brace' } ],
  systems: [ { firstMeasure: 0, measureCount: 6 } ],

  measures: [ Measure ],                      // in page order
  spans: [ Span ],                            // what runs between events

  layout: {                                   // only when read from a picture
    staffSpace: 22.4,                         // between staff lines, in pixels
    staves: [ { system: 0, x0: 210, x1: 2290, y0: 610, y1: 700 } ]  // each stave's box, in pixels
  },
  crossStaveChords: [ { upper: 12, lower: 31 } ],  // only when read from a picture, and there are any
  splitChords: [ [ 40, 41 ] ],                    // the same
  crossStaveBeams: [ [ 50, 51, 52, 53, 60, 61 ] ] // the same
}
```

`crossStaveChords` are the chords printed across two staves of a part, with
one stem: the reader reads each stave on its own, so such a chord is two
events, one on each stave, and these are their ids. They are found on the
picture (`findCrossStaveChords`): two notes at the same place and time on the
two staves, and a line of ink from one stave to the other by them that is not
a bar line. The mapper writes each as one chord (`joinCrossStaveChords`).

`splitChords` are chords with a second in them, read as two notes one after
the other: one head of a second is printed on the other side of the stem, and
the reader takes each side for a unit. They are found on the picture
(`findSplitChords`): two notes next to each other in a voice, a head's width
apart, with a second between them or at the same time, and one stem by them,
where two notes would have two. The mapper writes each as one chord
(`joinSplitChords`).

`crossStaveBeams` are the beamed groups whose notes are on two staves, as
event ids from left to right: groups with a note whose stem was followed, on
the picture, to the beam over the other stave (`findNotesUnderFarBeams`). The
evidence model starts the notes on the second stave of such a group too early,
so the mapper starts each note of it where the one before it ends
(`alignCrossStaveBeams`), and writes the group as one, in the voice of its
first note, with the other stave's notes `on next stave` or `on previous
stave` (`mergeCrossStaveBeams`).

The reader has a few passes of MSQ's own, each a no-op on a page without what
it is for, so the Rondo pages still read as MusicOCR reads them:

- a long stem through a whole system is not a bar line (`runsPastSystem`);
- a note under a beam over the other stave gets the beam's value
  (`findNotesUnderFarBeams`);
- a treble clef whose 8 or 15 the detector didn't see is found by how far it
  reaches past the stave (`findClefOctaves`), on a page with a staff space of
  10 pixels or more;
- grace notes read as ordinary ones are found by their smaller heads
  (`findGraceHeads`), and the heads of a grace chord are joined to it
  (`voices`);
- a key signature inside a measure is in force from there on, and after it
  (`events`), as a `key` direction.

And the mapper repairs two things the rhythm decoding gets wrong: a note
centred in its measure, read inside another voice, gets a voice of its own
(`separateCentredNotes`), and the time a voice skips right after a grace note
is taken out (`dropGraceGaps`); for each, a measure with no time signature
printed is then as long as its music.

`layout` is where the staves are on the picture, top to bottom, in its pixels:
from it the mapper keeps the proportions of the page (`calculatePageStyles`):
how wide a line is, and how far apart staves and lines are, all measured in
staff spaces. A reading made from a decoded page alone, as the tests make
them, has none, and its MSQ then has MSQ's sizes.

### Parts, groups and systems

- **`parts`**: one per instrument line, top to bottom, with how many staves it
  has (a piano is one part of two staves). The reader groups staves into parts
  by their braces and by how systems line up; a part is the same instrument on
  every system of the page.
- **`groups`**: the brackets and braces drawn across parts at the left of a
  system. `symbol` is `brace`, `bracket` or `line`.
- **`systems`**: the lines of music on the page, in order, each as a run of
  measures. The mapper keeps these as MSQ page lines (`new line`), so the MSQ
  lines up with the paper.

### Measure

A measure is one column of the page: the same bar on every staff of a system.

```js
{
  system: 0,                    // index into systems
  length: '3/2',                // in quarter notes, as decided by the reader
  staves: [ Stave | null ]      // every stave of every part, in part order:
                                // part 0's staves, then part 1's, …
}
```

A stave is `null` when that part has no staff in this system (an instrument
left out of a system to save room).

### Stave (one stave of one measure)

```js
{
  part: 0, staveInPart: 1,
  clef: 'F4',                   // in force at the start of the measure
  clefAtEnd: null,              // a clef changed inside the measure, if any
  key: 1,                       // fifths: -7…7, +1 is one sharp
  time: '3/8',                  // 'n/d', or 'other' when the reader could not tell
  timeShown: true,              // the time signature is printed in this measure
  barLines: { start: null, end: 'double' },
  endings: [ '1' ],             // volta labels over this measure: '1'…'9', or 'x'
  measureRest: false,           // a whole-measure rest
  multiRest: null,              // a rest of several measures: { count, confidence }, count null if
                                // unread; read by OCR when it ran (src/omr/text/readMultiRestCounts.js)
  repeatsPrevious: false,       // a measure-repeat sign
  directions: [ Direction ],
  voices: [ { voice: 1, events: [ Event ] } ]
}
```

- **Clefs**: `G2` (treble), `F4` (bass), `C3` (alto), `C4` (tenor), `C1`
  (soprano), `C2` (mezzo-soprano), `C5` and `F3` (baritone), `F5`, `G1`, the
  octave clefs `G2_8b`, `G2_8a`, `G2_15b`, `G2_15a`, `F4_8b`, `F4_8a`,
  `F4_15b`, `F4_15a`, and `perc`.
- **Bar lines**: `start` is `null` or `repeatStart`. `end` is `null` (a plain
  one), `double`, `final`, `repeatEnd`, `dashed` or `dotted`.
- **Voices** are numbered as the reader numbered them (1…8), and listed in
  that order. Voice numbers are per stave: voice 1 of the upper stave and
  voice 1 of the lower one are different voices.

### Event (one unit of a voice)

```js
{
  id: 17,                       // unique on the page
  kind: 'note',                 // 'note' | 'rest' | 'measureRest' | 'gap'
  type: 'eighth',               // see below; null for 'measureRest' and 'gap'
  dots: 0,
  duration: '1/2',              // in quarter notes, after dots and tuplet
  onset: '1/2',                 // from the start of the measure, in quarter notes
  tuplet: { actual: 3, normal: 2, bracket: 'start' },   // or null
  grace: null,                  // null | 'acciaccatura' | 'appoggiatura'
  stem: 'down',                 // 'up' | 'down' | null when the reader did not say
  beams: [ { level: 1, value: 'begin' } ],
  notes: [ Note ],              // a chord has several; a rest has none
  marks: [ 'staccato' ],
  arpeggiate: false,
  copied: false,                // repeated by a measure-repeat sign, not printed
  x: 188.35,                    // horizontal position on the page, in pixels
  symbol: 34,                   // the detection it was read from; null if none
  confidence: Confidence        // null for copied events and gaps
}
```

- **`type`**: `long`, `breve`, `whole`, `half`, `quarter`, `eighth`, `16th`,
  `32nd`, `64th`, `128th`, `256th`, `512th`.
- **`gap`**: time in a voice with nothing printed in it, which the rhythm
  decoder found from the onsets of what comes after. It has a `duration` and
  no `type`.
- **`measureRest`** takes the whole measure. Its `duration` is the measure's
  `length`.
- **`tuplet`**: `actual` notes in the time of `normal`, so a triplet is
  `{ actual: 3, normal: 2 }`. `bracket` is `start` on the first event of a run,
  `stop` on its last, and `null` between them.
- **`grace`**: `acciaccatura` is the one with a slash through its stem
  (upstream `unacc`); `appoggiatura` has none (upstream `acc`).
- **`tuplet`** runs without printed brackets are grouped by `createReading`:
  a run closes when its written values add up to `actual` times its shortest
  one (three eighths, or a quarter and an eighth, for `3/2`). A ratio the
  reader could not name (`other`) is no tuplet, and lowers the event's
  `duration` confidence to 0.
- **`beams`**: one entry per beam level the event takes part in. `value` is
  `begin`, `continue`, `end`, `forward hook` or `backward hook`.
- **`marks`**: `staccato`, `staccatissimo`, `accent`, `strongAccent`,
  `tenuto`, `softAccent`, `fermata`, `upBow`, `downBow`, `harmonic`,
  `openString`, `stopped`, `snapPizzicato`, `trill`, `mordent`, `breath`,
  `caesura`.

### Note (one pitch of a unit)

```js
{
  id: 31,                       // unique on the page, apart from event ids
  step: 'F', octave: 3,         // scientific pitch: C4 is middle C
  alter: 1,                     // the pitch as sounding, in semitones: -2…2
  accidental: null,             // the sign printed beside it, if one is
  unpitched: false,             // a percussion note
  confidence: { presence: 0.9997, pitch: 0.9996 }
}
```

- **`step` and `octave` are as written** on the staff: an octave sign over
  the note is not applied to them (the `octave` span says what it does to the
  sound). Upstream applies it, so `createReading` takes it off again for the
  notes under the sign.
- **`alter`** is what the note sounds, after the key signature and earlier
  accidentals in the measure. **`accidental`** is only what is printed:
  `sharp`, `flat`, `natural`, `doubleSharp`, `doubleFlat`, `naturalSharp`,
  `naturalFlat`, or `null`. MSQ needs both: it writes the printed sign and
  works out the rest itself.

### Direction (something placed by a measure, not by a note)

```js
{ kind: 'dynamic', value: 'p', below: true, atEvent: 17 }
{ kind: 'clef', clef: 'F4', beforeEvent: 22 }
{ kind: 'key', key: 1, beforeEvent: 22 }       // a key signature inside a measure
{ kind: 'segno', atEvent: 17 }
{ kind: 'coda', atEvent: 17 }
```

`value` of a dynamic is one of `p pp ppp pppp ppppp mp mf f ff fff ffff fffff
fp fz sf sfz sffz sfp sfpp rf rfz pf`. The reader places these by their x
position; `createReading` attaches each to the event nearest to it in the
same stave, wherever it is printed, so the mapper never deals in pixels. An
event holds one dynamic: of two nearest the same event, the second (left to
right) goes on the nearest event that has none yet.

### Span (something that runs from one event to another)

```js
{ kind: 'tie', from: 31, to: 40 }                     // note ids
{ kind: 'slur', from: 17, to: 22 }                    // event ids
{ kind: 'hairpin', type: 'crescendo', below: true, from: 17, to: 22 }
{ kind: 'octave', size: 8, direction: 'up', from: 17, to: 22 }
{ kind: 'pedal', from: 17, to: 22 }
```

- **`tie`** joins two notes of the same pitch, the second the next one of that
  pitch in its voice — possibly in the next measure, or on the next system.
- **`octave`**: `direction` `up` is played an octave higher than written
  (an `8va` above the staff), `down` lower.
- The two ends of a span can be on different systems of the page. A span
  from one page to the next cannot be in a reading: a reading is one page.
  `translateImagesToMsqPages` carries open ties and slurs over a page break.

### Texts (the printed words, when OCR ran)

`texts` is there only when the page was read with tesseract (`setupOmrModels`
loads it when `src/omr/model/tesseract/` is there); a reading without it is
still version 1 and has no words. It is made by `src/omr/text/`, which erases
the music, enlarges the page to a staff space of about 30 px, reads it, and
places each line by where it is against the staves and events:

```js
texts: {
  title: { text: 'RONDO', confidence: 0.97, size: 4.1 },  // or null; also:
  subtitle: null, leftSubtitle: null,              // left and right: the poet,
  rightSubtitle: { text: 'Muzio CLEMENTI\\n(1752-1832)', confidence: 0.62, size: 2.1 },  // the composer
  instruments: [ { measure: 0, firstStave: 0, lastStave: 1, text: 'Piano', confidence: 0.94 } ],
  tempos: [ { measure: 0, text: 'Allegro', confidence: 0.96 },   // a metronome mark also has
            { measure: 4, text: 'Andante', metronome: { note: 'quarter', dotted: true, perMinute: 72 }, confidence: 0.95 } ],
  lyrics: [ { event: 3, text: 'Glo', dashAfter: true, verse: 1, confidence: 0.95 } ],  // verse from 1; missing means 1
  labels: [ { event: 202, text: 'dim', placement: 'below', confidence: 0.88 },
            { event: 40, text: '3', placement: 'above', confidence: 0.97, fingering: true } ],
  pedals: [ { from: 12, to: 15, confidence: 0.94 } ],  // a "Ped." read as a word
  measureNumbers: { application: 'first', direction: 'up', first: 37, confidence: 0.69 }  // or null
}
```

A fingering is a digit the detector found over (or under) a note and
`fingeringDigits` told from a tuplet number, read with tesseract one by one
(`readFingerings`), on pages with a staff space of 8 px or more. A pedal is a
"Ped." the detector missed, read as a word: from its event to the one before
its release ("*"), before the next "Ped.", or the last of its measure; it is
put in `spans` too, unless one starts there already. `measureNumbers` are the
numbers alone over the measure starts: over the first measure of each line
(`first`) or others too (`all`), `up` or `down`; `first` is the number of the
page's first measure, as the numbers say (MSQ numbers from 1).

`measure` is an index into `measures` (the first measure of the system, for
an instrument title); `firstStave` and `lastStave` are indices into a
measure's `staves` (the staves of the part); `event` is an event id. A
confidence is tesseract's for the word, from 0 to 1 (the lowest of a line's
words for a heading, and of its lines).

A heading of several printed lines keeps them, top to bottom, joined by `\n`
(a backslash and an `n`, as MSQ writes a line break in a title); a line of
years, like `(1752-1832)`, is kept only with a name. Its `size` is the size of
its font, in staff spaces: from the height of the lines' boxes and from their
width for the letters read, the smaller, since a mark caught in a box or a
letter OCR missed only make it bigger.

### Confidence

```js
{
  presence: 0.9998,   // the symbol is really there
  symbol: 0.9999,     // what kind of symbol it is (its class)
  duration: 1,        // its dots and tuplet
  voice: 1,           // which voice it belongs to
  onset: 0.97         // where in the measure it starts; null if not decoded
}
```

Each is a probability (0…1) from the evidence model: the final reading's,
after the context of the neighbouring systems was taken into account. A
note's own `presence` and `pitch` are on the note. The mapper turns any value
under `options.confidenceCommentThreshold` into a comment in the MSQ, naming
which part of the reading it was unsure of.

## From `built` to a reading

What `createReading` (M5) does to each part of the upstream tree:

| Reading | Upstream (`write.js` at the tap point) |
| --- | --- |
| `parts`, `groups` | `planParts(rd)`, `partGroups(rd, plans)` |
| `systems` | `rd.layout.systems`, measures counted per system |
| `measures[i].length` | `columnLengths(built)` |
| `staves[j]` | `built[part][i].staves[k]`, flattened |
| `clef`, `key`, `time` | `staff.state` (`barState`) |
| `clefAtEnd`, `barLines`, `endings`, `measureRest`, `multiRest`, `repeatsPrevious`, `timeShown` | `staff.marks` (`endClef`, `left`, `right`, `endings`, `multirest`, `repeatBar`, `meter`) |
| `voices` | `staff.voices` (a `Map` of voice → events) |
| an `event` | an `event()` record, upstream chord members (`chord: true`) folded into the event before them as more `notes` |
| `duration`, `onset` | `dur`, `onset` (`Fraction`s, written `'n/d'`) |
| `tuplet` | `tup` and `tupletMark` |
| `notes[k].accidental` | `accidental` (MusicXML names, renamed) |
| `marks` | `marks` (detector classes, renamed) |
| `directions` | `staff.dirs` (`dyn`, `clef`) and `pre` (`segno`, `coda`) |
| `spans` | `drawn` (`tie`, `slur`), `dirs` `wedge` start and stop, `pre`/`post` `octave` and `pedal` |
| `confidence` | `rd.tok.get(symbol)`: `real.p`, `cls.p`, `pos.p`, `dots.p`·`tup.p`, `voice.p`, `onset_p` |

## What is not in version 1

The detector finds more than the reader decodes. These are left out of the
reading for now, because the upstream writer does not place them, and are
listed in `classCoverage.md`:

- glissandos, single-note and two-note tremolos;
- quarter-tone and arrow accidentals;
- tablature, and percussion beyond unpitched notes;
- which stave a beamed group that crosses to the other stave belongs to: its
  notes are on the staves they are printed on, each with its value (a note
  under the beam over the other stave gets it from the beams by its stem,
  `findNotesUnderFarBeams`), one after the other, but only those under the
  part of the beam the detector found: the notes at its ends can be left out;
- a third and a fourth voice on a stave: the reader decodes two at most, so
  they are folded into the second, overlapping it;
- similes in MSQ's own font: the detector finds no simile sign on them;
- page numbers and handwriting; fingerings on a page with a staff space under
  8 px (they are taken out, not written). The rest of the printed words are in
  `texts` (above), when OCR ran.
