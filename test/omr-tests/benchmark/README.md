# The OMR benchmark

How well recognition reads, measured by `scripts/omr-benchmark.js`
(`npm run omr:benchmark`): every page here is read from its picture to MSQ,
and the notes the MSQ sounds are compared with the notes printed on the page.
The suites page of the docs (Testing → The four suites) says how.

| Path | What it is |
| --- | --- |
| `rondo/` | what is printed on the three Rondo pages in `../pages/`: a MIDI of the piece, and which measures each page has |
| `generated/` | pages MSQ drew, with the MSQ they were drawn from: `<name>.png` as drawn, `<name>-scan.jpg` as a scanner might give it |
| `visual/` | every visual test drawn as `<name>.png`, with its MSQ: not in git, drawn by `npm run omr:benchmark:draw-visual` |
| `results.json` | the last run's results, with the machine and models they were measured with |
| `notesOfPageSchema.js` | the notes a page schema sounds, by measure, as written |
| `notesOfReferenceMidi.js` | the notes of one page of a reference MIDI, in the same shape |
| `compareNotes.js`, `editDistance.js` | the note and pitch error rates |

## Where they come from

- `rondo/WIMA.7fe7-cl362bc.mid` and `rondo/manifest.json` are MusicOCR's
  reference for its test pictures, at the commit the port is pinned to
  (`75d48c9e6c3e5be8014cb8bdd991581eec5820b1`, `test_images/reference/`). The
  MIDI is Clementi's Sonatina Op. 36 No. 2, movements II and III, from WIMA
  (IMSLP #218430), public domain; the Rondo starts at tick 20160. SHA-256
  `f3e00a0c…` (MIDI) and `321da256…` (manifest).
- `generated/` is made by `tools/omr/render-benchmark-pages.mjs` from the
  visual tests it names, drawn with Bravura in headless Chrome. Make it again
  only when that list changes or MSQ draws differently, and commit the
  pictures with the results they give.
