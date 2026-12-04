# From MusicOCR's ink.js

Page-level ink operations of copisteria's front end: the page-relative
ink threshold, scan-frame removal, shading flattening (scipy's
grey_closing / uniform_filter with their exact window origins), and
vertical ink-run measurements. Images are { data, width, height } with
data a Uint8Array (grey levels, or 0/1 masks) or Float32Array.

Part of the JavaScript port of copisteria (Apache-2.0, Copyright 2026
KobiMusic, https://github.com/kobimusic/copisteria) — see NOTICE.

Ported by tools/omr/port-musicocr.mjs; one file a declaration.
