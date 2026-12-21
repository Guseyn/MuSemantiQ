# FAQ and limitations — MuSemantiQ docs

> Documentation for MuSemantiQ: the MSQ language, the JavaScript API, the web components and the tools.

# FAQ and Limitations

## [](https://musemantiq.com/docs/reference/faq#questions)Questions

### [](https://musemantiq.com/docs/reference/faq#do-i-need-to-install-anything-besides-nodejs)Do I Need to Install Anything Besides Node.js?

- For the low-level API, the browser example and the CLI: no, Node.js 22 or newer is enough. `npm install` only downloads **c8**, for test coverage.
- For the dev tools: they also need [nodes](https://github.com/Guseyn/nodes.js), [EHTML](https://github.com/Guseyn/EHTML) and [e-ui](https://github.com/Guseyn/e-ui), but `npm run dev-tools:setup` downloads them for you. See [Dev tools](https://musemantiq.com/docs/dev-tools/overview).
- For these docs: you need the same three libraries next to the repository.

### [](https://musemantiq.com/docs/reference/faq#how-do-i-run-the-browser-example)How Do I Run the Browser Example?

```
npm run browser-app:setup
npm run browser-app
```

The first command copies the engine, the web components and the fonts into the app. Run it again after you change `src/` or `web-components/`. The second one only starts the server, at [https://127.0.0.1:8888](https://127.0.0.1:8888/). See [Browser app](https://musemantiq.com/docs/examples/browser-app).

### [](https://musemantiq.com/docs/reference/faq#can-i-install-it-from-npm)Can I Install It From npm?

Not at the moment. You download the repository and use `src/api.js` for the engine, `src/language/api.js` for parsing only, and `web-components/` for the elements. See [Low-Level API](https://musemantiq.com/docs/api/overview).

### [](https://musemantiq.com/docs/reference/faq#does-the-parser-stop-at-the-first-mistake)Does the Parser Stop at the First Mistake?

No. It draws everything it understood and gives you an error, with its line, for everything it didn't. The CLI still writes its files and then exits with code **1**. See [Handling errors](https://musemantiq.com/docs/language/handling-errors).

### [](https://musemantiq.com/docs/reference/faq#is-the-output-always-the-same-for-the-same-text)Is the Output Always the Same for the Same Text?

Yes. The same text with the same fonts gives the same SVG and MIDI, byte for byte. The tests rely on that. See [The four suites](https://musemantiq.com/docs/testing/the-suites).

### [](https://musemantiq.com/docs/reference/faq#which-music-fonts-can-i-use)Which Music Fonts Can I Use?

**Bravura** and **Leland**, because only they have a music-js table. The repository also has **Petaluma** and **MuseJazz**, but without tables. You can make a table from any SMuFL font with the font generator. See [SMuFL to music-js font](https://musemantiq.com/docs/tools/smufl-font-generator).

### [](https://musemantiq.com/docs/reference/faq#does-playback-need-the-internet)Does Playback Need the Internet?

Only if you don't give the player a sound font. Then it loads the default Magenta sound font, **SGM Plus**, from Google. You can make your own sound font from any General MIDI `.sf2` file. See [Magenta soundfont builder](https://musemantiq.com/docs/tools/magenta-soundfont-builder).

### [](https://musemantiq.com/docs/reference/faq#how-do-i-write-several-pages)How Do I Write Several Pages?

Separate them with a line `====next page====`. The CLI writes one SVG per page and one MIDI file for all of them. It can also take a folder with one file per page. See [CLI](https://musemantiq.com/docs/examples/cli).

### [](https://musemantiq.com/docs/reference/faq#can-i-bring-in-scores-i-already-have)Can I Bring In Scores I Already Have?

Not at the moment. MSQ can't import scores from other formats, so you write them in MSQ.

### [](https://musemantiq.com/docs/reference/faq#can-i-send-a-pull-request)Can I Send a Pull Request?

No, pull requests are not accepted. You can fork the project under the [license](https://musemantiq.com/docs/reference/license). Issues, suggestions and discussions on [GitHub](https://github.com/Guseyn/MuSemantiQ/issues) are welcome.

## [](https://musemantiq.com/docs/reference/faq#limitations)Limitations

1. **No PDF or PNG.** The engine draws SVG only. To get a PDF, print the SVG from a browser.
2. **Safari works through a polyfill.** The components load it themselves, so you don't need to do anything. It's checked in WebKit, but not yet in Safari itself.
3. **Measures are not checked.** A time signature is drawn, not enforced, so you can put as many units into a measure as you want. See [Time signatures](https://musemantiq.com/docs/language/time-signatures).
4. **No automatic line breaks.** Measures stay on the page line you wrote them on. See [Page lines](https://musemantiq.com/docs/language/page-lines).
5. **Two music fonts.** Only Bravura and Leland have music-js tables.

> **TO WRITE**  which of the limitations above are planned and which are deliberately out of scope (PDF and PNG output, automatic line breaks)

Read next: [License](https://musemantiq.com/docs/reference/license)
