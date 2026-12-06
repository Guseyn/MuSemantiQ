# From MusicOCR's detect.js

The copista symbol detector around its two ONNX graphs: the page is read
at the size that puts the staff space at 10.6 px (checked against a first
read at 2048 px), the trunk's objectness peaks are carried to the
verifier, and its readings are decoded into detection records (class,
confidence, box, and note / rest attributes). Port of copisteria's
detect.py, pipeline.detections and the obj-recall decoding.

Part of the JavaScript port of copisteria (Apache-2.0, Copyright 2026
KobiMusic, https://github.com/kobimusic/copisteria) — see NOTICE.

Ported by tools/omr/port-musicocr.mjs; one file a declaration.
