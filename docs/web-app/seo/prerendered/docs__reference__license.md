# License — MuSemantiQ docs

> Documentation for MuSemantiQ: the MSQ language, the JavaScript API, the web components and the tools.

# License

MuSemantiQ is under the **Credited Source License (CSL) v1.0**. In short: you can build whatever you want, just don't erase where it came from.

## [](https://musemantiq.com/docs/reference/license#1-what-you-can-do)1. What You Can Do

- Use, copy, change and share MuSemantiQ, for any purpose, including commercial use.
- Fork it and keep your changes private.
- Sell a product built on it.

## [](https://musemantiq.com/docs/reference/license#2-what-you-have-to-do)2. What You Have to Do

1. Any copy or changed version must say **Based on MuSemantiQ** and link to [https://github.com/Guseyn/MuSemantiQ](https://github.com/Guseyn/MuSemantiQ).
2. A commercial product must show a **Powered by MuSemantiQ** credit on its website or a similar public place, or link to the repository.
3. Forks of your fork, and anything built from its code, language design or API, must credit MuSemantiQ too.
4. You can't use my name to promote your work without my written permission.
5. AI models, bots and datasets may use the project only with a visible credit and a link to the repository. An AI product that uses it must credit it in its output or documentation.

It comes **as is**, without any warranty.

Pull requests are not accepted. Issues, suggestions and discussions are welcome.

## [](https://musemantiq.com/docs/reference/license#3-what-a-credit-looks-like)3. What a Credit Looks Like

A line in your footer, about page or documentation is enough:

```
Powered by <a href="https://github.com/Guseyn/MuSemantiQ">MuSemantiQ</a>
```

A fork says it in its README:

```
Based on MuSemantiQ — https://github.com/Guseyn/MuSemantiQ
```

## [](https://musemantiq.com/docs/reference/license#4-code-and-fonts-with-their-own-licenses)4. Code and Fonts With Their Own Licenses

| Where | What | License |
| `src/drawer/lib/opentype` | opentype.js | MIT |
| `src/drawer/lib/svgpath` | svgpath | MIT |
| `src/midi/lib/@tonejs`, `web-components/lib/@tonejs` | [@tonejs](https://github.com/tonejs)/midi | MIT |
| `src/midi/lib/midi-file`, `web-components/lib/midi-file` | midi-file | MIT |
| `web-components/lib/@magenta/music` | parts of magenta-js | Apache-2.0 |
| `web-components/lib/html-midi-player` | html-midi-player | BSD-2-Clause |
| `web-components/lib/custom-elements-polyfill.js` | the custom elements polyfill by Andrea Giammarchi | ISC |
| `src/omr/lib/jpeg-js` | the JPEG decoder of jpeg-js, which came from pdf.js | BSD-3-Clause, the decoder Apache-2.0 |
| `src/omr/common`, `src/omr/vocabulary`, `src/omr/detector`, `src/omr/frontEnd`, `src/omr/evidence`, `src/omr/reader` | the files ported from [MusicOCR](https://github.com/pauldubois98/OpticalMusicRecognition), which ported them from [copisteria](https://github.com/kobimusic/copisteria) (see `src/omr/NOTICE`) | MIT, from Apache-2.0 code |
| `src/omr/purejs` | MuSemantiQ's own ONNX interpreter, written from the ONNX specification; where it leaves a choice open it does what ONNX Runtime does | the license of this repository |
| `src/omr/model`, downloaded, not in the repository | the copista recognition models ([2m](https://huggingface.co/kobimusic/copista-2m), [28m](https://huggingface.co/kobimusic/copista-28m)) by [KobiMusic](https://kobi.music/) | Apache-2.0 |
| `src/omr/model/onnxruntime-web`, downloaded, not in the repository | ONNX Runtime Web, which runs the models | MIT |
| `src/omr/model/pdfjs`, downloaded, not in the repository | pdf.js, which draws the pages of a PDF in the browser | Apache-2.0 |
| `src/omr/model/tesseract`, downloaded, not in the repository | [Tesseract](https://github.com/tesseract-ocr/tesseract), the OCR that reads the printed words, in its WebAssembly build from [tesseract.js-core](https://github.com/naptha/tesseract.js-core), and its English model from [tessdata_best](https://github.com/tesseract-ocr/tessdata_best) | Apache-2.0 |
| `src/drawer/font/music` | Bravura, Leland, Petaluma, MuseJazz | SIL Open Font License 1.1 |
| `src/drawer/font/text` | Noto Serif, Noto Sans | SIL Open Font License 1.1 |
| `src/drawer/font/chord-letters` | Gentium Plus, Gothic A1 | SIL Open Font License 1.1 |
| `docs/web-app/static/js/docs/lib/mermaid` | Mermaid, for the diagrams in these docs | MIT |
| `docs/web-app/static/js/docs/diagram-icons.js` | Material Symbols, the icons in these docs | Apache-2.0 |

The dev tools and these docs also use my libraries [nodes](https://github.com/Guseyn/nodes.js), [EHTML](https://github.com/Guseyn/EHTML) and [e-ui](https://github.com/Guseyn/e-ui), under the MIT license. Only the browser example's copy of nodes and its `e-ui.css` are committed to this repository.

## [](https://musemantiq.com/docs/reference/license#5-the-full-text)5. The Full Text

The full text is in the [LICENSE](https://github.com/Guseyn/MuSemantiQ/blob/main/LICENSE) file. If anything here differs from it, the file is what counts.

Read next: [Changelog](https://musemantiq.com/docs/reference/changelog)
