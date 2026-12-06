# From MusicOCR's py.js

Python / numpy semantics the copisteria port depends on, in one place:
banker's rounding, floor division and modulo, numpy's median and linear
percentile, upper medians (sorted[len // 2]) and exact fractions.

Part of the JavaScript port of copisteria (Apache-2.0, Copyright 2026
KobiMusic, https://github.com/kobimusic/copisteria) — see NOTICE.
* Python's round(): halves go to the even neighbour.

Ported by tools/omr/port-musicocr.mjs; one file a declaration.
