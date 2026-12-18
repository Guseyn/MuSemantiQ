```bash
# A score and a performance from one file
node cli-app/msq.js --input ode.msq --svg --midi --out build

# Every page of a folder, one SVG each, and one continuous MIDI
node cli-app/msq.js --input pages/ --svg --midi --out build

# From a pipe: the page schema as JSON, and the highlighted source as HTML
cat sonata.msq | node cli-app/msq.js --page-schema --highlights --out build

# Pictures of printed music in, a MSQ file per page out
node cli-app/msq.js omr scans/1.png scans/2.png --out build --name sonata

# Or run it with no arguments, and answer a few questions
node cli-app/msq.js
```
