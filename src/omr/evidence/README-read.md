# From MusicOCR's read.js

Read a page: detections → front end → the evidence model → every
symbol's final reading. Each system is read in a window with its
neighbours, and only its own tokens are taken from that window. A
reading keeps, per head, the detector's choice, the final choice, its
probability and the evidence (nats) the context added. Port of read.py
and revise.read_revised.

Part of the JavaScript port of copisteria (Apache-2.0, Copyright 2026
KobiMusic, https://github.com/kobimusic/copisteria) — see NOTICE.

Ported by tools/omr/port-musicocr.mjs; one file a declaration.
