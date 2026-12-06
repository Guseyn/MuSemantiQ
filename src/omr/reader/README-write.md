# From MusicOCR's write.js

A page's reading → MusicXML. Transcription only: every decision was the
evidence model's. Bars are the model's real notes / rests per voice;
pitches are staff positions under the bar's clef; alterations are decoded
per bar from the readings and the accidental glyphs; onsets, durations and
tuplets are decoded jointly per voice (Viterbi over 48ths of a quarter);
the page's meter is decoded with its bars. Port of write.py (without the
OCR-text features: part names, words, multi-rest counts).

Part of the JavaScript port of copisteria (Apache-2.0, Copyright 2026
KobiMusic, https://github.com/kobimusic/copisteria) — see NOTICE.

Ported by tools/omr/port-musicocr.mjs; one file a declaration.
