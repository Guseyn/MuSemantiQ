# From MusicOCR's image.js

Page images as the copisteria reader sees them: 8-bit grey, resized with
Pillow's Lanczos filter. Both functions reproduce Pillow's integer
arithmetic (Convert.c rgb2l, Resample.c 8bpc two-pass), so the JS reader
sees the same pixels as the Python one. Pure functions, no DOM.

Part of the JavaScript port of copisteria (Apache-2.0, Copyright 2026
KobiMusic, https://github.com/kobimusic/copisteria) — see NOTICE.
* RGBA bytes → 8-bit grey, as Pillow's convert("L") (ITU-R 601-2 luma).

Ported by tools/omr/port-musicocr.mjs; one file a declaration.
