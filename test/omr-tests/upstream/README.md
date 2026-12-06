# Upstream reference readings

What MusicOCR's port of copisteria decodes from three printed pages, dumped at
the point where its writer would start MusicXML — the point the reading is
defined at (`src/omr/reading/readingShape.md`). They are what `createReading`,
the ported decoder and the whole recognizer are checked against; all but the
last need no models and no network.

| File | What it is |
| --- | --- |
| `<page>.tap.json` | the decoded tree (`built`), its spans, parts and systems, with the evidence model's confidence on every event |
| `<page>.musicxml` | what MusicOCR writes from that same tree, to compare pitches and rhythms against |
| `<page>.tokens.json` | the evidence model's reading of every symbol, and the bar lines the revision added: with the detections in `../layouts/expected`, what the decoder starts from |

## The pages

Muzio Clementi, Sonatina Op. 36 No. 2, III. Rondo (Allegro), G major, 3/8,
from MusicOCR's test images (`test_images/Rondo-MuzioClementi-{0,1,2}.png`).
The score is public domain (IMSLP, WIMA). One part, two staves, six systems
per page; the reader finds 36, 38 and 37 measures, which are bars 1–36, 37–74
and 75–111 of the reference.

The images are in `../pages/`, as they are in MusicOCR at the commit below
(SHA-256 `bfd0a807…`, `c0387de0…`, `43368f12…`). The detector and front end are
checked on them (`../layouts/`, made by `tools/omr/dump-musicocr-layout.mjs`).

## How they were made

- MusicOCR at `75d48c9e6c3e5be8014cb8bdd991581eec5820b1`, its reader
  unchanged but for one hook (`tools/omr/musicocr-tap.patch`).
- The copista-2m detector and the evidence model, from
  `pauldubois98/musicocr-models` at `049d45cf85545b169392bc4376b7cf0570408f44`
  (`npm run omr:fetch-models`).
- MusicOCR's fingering filter on, as the recognizer will have it.
- onnxruntime-web 1.31.1 (the WebAssembly build), on one thread, as MuSemantiQ runs it.

Two runs give the same bytes. To make them again, follow the header of
`tools/omr/dump-musicocr-tap.mjs`; do that only when one of the pins above
changes, and change the pins in `src/omr/omrModelSources.js` in the same commit.

Code and weights: Apache-2.0, Copyright 2026 KobiMusic (copisteria, copista);
MusicOCR's additions: MIT. See the NOTICE downloaded with the models.
