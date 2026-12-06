# jpeg-js (decoder only), vendored

- Package: `jpeg-js` 0.4.4 from npm, https://github.com/eugeneware/jpeg-js
  (tarball sha256 `269f988267bc71efe58baf97e8b2da064b5bbbbb8b0eab11e2149049935e1160`).
- License: BSD-3-Clause (`LICENSE`). The decoder itself is Copyright 2011
  notmasteryet, Apache-2.0, as its header says (it came from pdf.js).
- Changed: only the export at the end of `lib/decoder.js`, which is now
  `export default decode` instead of `module.exports` or a `window` global.
  Callers pass `useTArray: true`, so it never needs Node's `Buffer`.

Used by `src/omr/input/decodeJpegToGrayscale.js`. Not linted, not counted in
coverage (see `eslint.config.js` and `.nycrc.json`).
