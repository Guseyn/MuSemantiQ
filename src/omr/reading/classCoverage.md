# Class coverage: what the detector sees, what MSQ can say

The copista detector has **270 classes**, listed in `copista-meta.json`
(downloaded with the models; the list is pinned with them in
`src/omr/omrModelSources.js`). This table takes them family by family — all 37
families, every class — and says, for each, three things:

- **Read**: whether the upstream reader decodes it into the tree the reading
  is taken from (see `readingShape.md`). A class can be detected and still not
  be read: the writer does not place it.
- **Reading**: where it ends up in a reading of version 1.
- **MSQ**: what the mapper turns it into, and how well.

Status in the last column:

- **yes**: mapped as it is.
- **near**: mapped to the closest thing MSQ has, and the difference is noted.
- **no**: MSQ has no way to say it. The mapper leaves it out and, when it
  matters for reading the music, adds a comment saying what was there.
- **later**: possible in MSQ, but not in the reading yet, because the upstream
  writer does not decode it.
- **part**: not a symbol of its own, only a piece of another one (a beam, a
  flag, the end of a bracket), used by the reader to build that one.

| Family | Classes | Read | Reading | MSQ | Status |
| --- | --- | --- | --- | --- | --- |
| `note` | `whole half quarter eighth 16th 32nd 64th 128th 256 512 breve long x` | yes | `event.kind: 'note'`, `type` | `unitDuration` 4 … 1/256 | yes; `512` no (MSQ stops at 1/256); `x` (unreadable head) is read as the duration the model settles on |
| `rest` | `whole half quarter eighth 16th 32nd 64th 128th breve long x` | yes | `kind: 'rest'` | rest of that duration | yes |
| `mRest` | `measure` | yes | `kind: 'measureRest'`, `measureRest` | `with measure rest` | yes |
| `multiRest` | `multiRest` | yes, count by OCR | `multiRest` | `with multi measure rest N times` | the count is read by OCR above the rest; without OCR, or unread, it is 1, with a comment |
| `mRpt` | `mRpt` | yes | `repeatsPrevious`, `copied` events | `with simile of previous measure` | yes |
| `multiRpt` | `multiRpt` | yes | `repeatsPrevious` | `with simile of two previous measures` | near: upstream reads it as repeating one measure |
| `dots` | `1 2 3 4` | yes | `dots` | `dotted`, `with N dots` | yes |
| `flag` | `flag` | yes | — | — | part (gives the duration) |
| `beam` | `beam` | yes | `beams` | `beamed with next`, `beamed with only primary line` | yes |
| `accid` | `sharp flat natural dsharp dflat natsharp natflat` | yes | `note.accidental` | `sharpKey flatKey naturalKey doubleSharpKey doubleFlatKey` | yes; `natsharp`, `natflat` near (written as `sharp`, `flat`) |
| `accid` | `1qs 1qf 3qs 3qf` | no | — | `demisharp demiflat sesquisharp sesquiflat` | later |
| `accid` | `su sd fu fd nu nd bf` | no | — | — | no (arrow and other microtonal signs) |
| `accid` | `ks` | yes | `key` | — | part (one accidental of a key signature) |
| `keySig` | `0 1s … 7s 1f … 7f` | yes | `key` (fifths) | `key signature is …` (all 15; `x to c major` when it cancels) | yes |
| `meterSig` | 82 classes, `1_1` … `20_8`, and `x` | yes | `time`, `timeShown` | `time signature is n:d` | yes for the 22 meters the reader decodes; others are `time: 'other'` and fall back on the measure lengths |
| `clef` | `G2 F4 C3 C4 C1 C2` | yes | `clef` | `treble bass alto tenor soprano mezzo soprano` | yes |
| `clef` | `F3 C5` | yes | `clef` | `baritone` | yes |
| `clef` | `G2_8a G2_8b G2_15a G2_15b` | yes | `clef` | `octave eight up`, `octave eight down`, `octave fifteen up`, `octave fifteen down` | yes |
| `clef` | `F4_8a F4_8b F4_15a F4_15b` | yes | `clef` | — | near: written as `bass`, with a comment |
| `clef` | `F5 G1` | yes | `clef` | — | near: the nearest clef with the same middle line, with a comment |
| `clef` | `perc TAB5` | `perc` only | `clef`, `note.unpitched` | — | no |
| `barLine` | `single double final dotted dashed repeat_start repeat_end` | yes | `barLines` | `ends with double barline`, `… double bold barline`, `… dotted barline`, `with repeat sign at the start / end` | yes; `dashed` near (as `dotted`) |
| `measure` | `measure` | yes | `measures` | `measure` | part (a whole bar, for the front end) |
| `ending` | `1` … `9`, `x` | yes | `endings` | `volta with text "1."` | yes |
| `repeatMark` | `segno coda` | yes | `directions` `segno`, `coda` | `sign …`, `coda …` | yes |
| `grpSym` | `brace bracket` | yes | `groups` | `brace / bracket from stave a to stave b` | yes |
| `grpSym` | `line` | yes | `groups` | — | no (MSQ joins staves with braces and brackets only) |
| `curve` | `curve` | yes | `spans` `tie`, `slur` | `tied with next`, `slur …` | yes |
| `tuplet` | `2` … `12`, `x` | yes | `tuplet` | `tuplet N from unit a to unit b` | yes for `3/2 2/3 5/4 6/4 4/3 7/4`; the rest decode as `other` and near |
| `tupletNum` `tupletBracket` | | yes | `tuplet.bracket` | `with brackets` | part |
| `spanEnd` | `tl tr bl br` | yes | — | — | part (the hooks of voltas and brackets) |
| `artic` | `stacc acc ten marc stacciss` | yes | `marks` | `staccato accent tenuto marcato spiccato` | yes |
| `artic` | `upbow dnbow harm snap stop` | yes | `marks` | `up bow`, `down bow`, `natural harmonic`, `snap pizzicato`, `left hand pizzicato` | yes |
| `artic` | `acc-soft open` | yes | `marks` | — | no |
| `fermata` | `fermata` | yes | `marks` | `with fermata` | yes |
| `trill` `mordent` | | yes | `marks` | `with trill`, `with mordent` | yes |
| `breath` `caesura` | | yes | `marks` | `with breath comma before`, `… double slashes before` | near: MSQ puts a breath mark before the next unit, the page after this one |
| `arpeg` | `arpeg` | yes | `arpeggiate` | `is arpeggiated` | yes |
| `dynam` | `p pp ppp pppp ppppp mp mf f ff fff ffff fffff fp fz sf sfz sffz sfp sfpp rf rfz pf` | yes | `directions` `dynamic` | `with dynamic "p"` | yes |
| `dynam` | `dynam m n r s z` | yes | — | — | part (letters of a dynamic the detector could not read whole) |
| `hairpin` | `cres dim` | yes | `spans` `hairpin` | `crescendo` / `diminuendo` | yes |
| `hairpin` | `x` | no | — | — | no |
| `octave` | `8a 8b 15a 15b` | yes | `spans` `octave` | `octave up / down`, `two octaves up / down` | yes |
| `octave` | `8` | no | — | — | later (the reader cannot tell up from down) |
| `pedal` | `pedal` | yes | `spans` `pedal` | `with pedal`, `with release` | yes |
| `gliss` | `gliss` | no | — | `glissando` | later |
| `bTrem` `fTrem` | | no | — | `with tremolo`, `with tremolo with next` | later |

Counted: 270 classes in 37 families. Grace notes are not classes: they are an
attribute of a note (`grace`: `acc`, `unacc`), and map to `is grace` and `is
crushed grace`. Stem direction (`stem_dir`) and voice (`voice_slot`) are
attributes too, and map to `with stem up/down` and to MSQ voices.

## What the detector does not see at all

None of the 270 classes is text. Titles, tempo words, lyrics, instrument names
and words by the notes are read by OCR instead, tesseract, in `src/omr/text/`,
into the reading's `texts` (see `readingShape.md`). The count of a multi-measure rest
is read by OCR too, apart: digits only, in the area above each rest. So is a
metronome mark's number; its note, which the detector doesn't find above the
staves, is read from the pixels (`src/omr/text/readMetronomeMarks.js`). Fingering
digits read as tuplet numbers are dropped before the reader (MusicOCR's
fingering filter), and OCR leaves out digits anywhere else on purpose.

## Where to change this

When the reading gains a field (a new reading version), or the mapper learns a
new construct, the row changes here in the same commit, so this file stays the
answer to "can OMR produce X?".
