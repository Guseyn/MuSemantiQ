```js
// render.js: a page of MSQ in, score.svg and score.mid out
import fs from 'node:fs'
import {
  setupFonts,
  generateIntermediateStructuresForSinglePage,
  generateStylesForSinglePage,
  generateSvgForSinglePage,
  generateMidiForSinglePage
} from '#msq/api.js'

// 1. Load the fonts, once. Node.js has built-in defaults;
//    a browser passes a font config.
const supportedFontSources = await setupFonts()

// 2. Parse the page. Mistakes come back in `errors`, never thrown.
const { pageSchema, customStyles, midiSettings, errors } =
  generateIntermediateStructuresForSinglePage({
    pageText: 'treble clef\nc d e f g'
  })

// 3. Merge the page's own styles with the loaded fonts.
const pageStyles = generateStylesForSinglePage({
  customStyles,
  supportedFontSources
})

// 4. Engrave, and perform.
const svg = generateSvgForSinglePage({ pageSchema, pageStyles })
const midi = generateMidiForSinglePage({ pageSchema, midiSettings })

fs.writeFileSync('score.svg', svg)
fs.writeFileSync('score.mid', midi.data)
```
