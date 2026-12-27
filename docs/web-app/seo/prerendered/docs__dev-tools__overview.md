# Overview — MuSemantiQ docs

> The MuSemantiQ dev tools: a small web app for working on its music fonts, its sound fonts and its tests, and how to run it.

# Overview

The dev tools are a small web app for working on MuSemantiQ itself: its fonts, its sound fonts and its tests.

## [](https://musemantiq.com/docs/dev-tools/overview#how-to-run-them)How to Run Them

Run these from the root of the repository. The first time, set the tools up:

```
npm run dev-tools:setup
```

- It downloads [nodes](https://github.com/Guseyn/nodes.js), [EHTML](https://github.com/Guseyn/EHTML) and [e-ui](https://github.com/Guseyn/e-ui) from GitHub as zip files, and puts them inside `dev-tools/`. Before downloading, it shows what it's going to download and asks if it's okay. Answer **y** to continue.
- Then it copies `src`, `web-components` and the fonts into the app.
- Run it again after you change `src/` or `web-components/`. Or keep `npm run watch:src` running.

Then start the server:

```
npm run dev-tools
```

- The server starts after about five seconds.
- Open [https://127.0.0.1:8889](https://127.0.0.1:8889/). The certificate is only for local development, so the browser warns you once.

If you can't answer the question, for example on CI, you can download the libraries without it:

```
npm run dev-tools:download -- --yes
```

![Dev tools](https://musemantiq.com/images/dev-tools/overview.png)

## [](https://musemantiq.com/docs/dev-tools/overview#the-tools)The Tools

- [Font viewer](https://musemantiq.com/docs/dev-tools/font-viewer): trace a glyph out of a music font, see it in real music, and write it back into the music-js font.
- [Music font generator](https://musemantiq.com/docs/dev-tools/music-font-generator): turn a SMuFL `.otf` into a music-js font.
- [Magenta soundfont generator](https://musemantiq.com/docs/dev-tools/soundfont-generator): render an `.sf2` soundbank into the samples the MIDI player plays.
- [Test viewer](https://musemantiq.com/docs/dev-tools/test-viewer): compare what the last test run produced with the committed baselines, and adopt the new ones.

To change the engine itself, read [Adding a Feature](https://musemantiq.com/docs/dev-tools/adding-a-feature). It follows one command from the language to the drawer.

## [](https://musemantiq.com/docs/dev-tools/overview#good-to-know)Good to Know

- The tools read and write files in your working tree, so every change they make shows up in `git status`.
- They have no login, and some of them write files or start long processes. Run them only on your own machine. The server listens only on **127.0.0.1**.

Read next: [Font viewer](https://musemantiq.com/docs/dev-tools/font-viewer)
