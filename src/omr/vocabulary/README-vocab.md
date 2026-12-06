# From MusicOCR's vocab.js

Every vocabulary the copisteria reader reads or predicts. The detector's
270 classes come from copisteria's taxonomy (models/yolo_v7_taxonomy.json),
so a token's class posterior and the model's class head share one index.
Port of vocab.py.

Part of the JavaScript port of copisteria (Apache-2.0, Copyright 2026
KobiMusic, https://github.com/kobimusic/copisteria) — see NOTICE.

Ported by tools/omr/port-musicocr.mjs; one file a declaration.
