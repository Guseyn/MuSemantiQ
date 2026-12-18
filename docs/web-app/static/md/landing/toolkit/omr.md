```js
// read.js: a photo of printed music in, a page of MSQ out
import fs from 'node:fs'
import { setupOmrModels, translateImageToMsq } from '#msq/api.js'

// 1. Load the models, once. Fetch them first with `npm run omr:fetch-models`.
const omrModels = await setupOmrModels()

// 2. Read a picture: PNG, JPEG or a phone photo.
const picture = fs.readFileSync('rondo.png')
const { msqText, diagnostics } = await translateImageToMsq(picture, { omrModels })

// 3. A draft to correct: the places to check are listed at the top.
fs.writeFileSync('rondo.msq', msqText)
console.log(diagnostics.timings) // how long each step took, in ms
```
