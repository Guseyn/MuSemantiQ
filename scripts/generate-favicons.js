#!/usr/bin/env node

/*
The site's favicons: the M of the logo (docs/web-app/static/images/logo.svg).

    npm run docs:favicons

Writes into docs/web-app/static/images/favicon/, and the files are committed. It needs
`rsvg-convert` (`brew install librsvg`).

  favicon.svg            the tab, in browsers that take an SVG
  favicon.ico            16, 32 and 48 px, for the rest and for /favicon.ico
  apple-touch-icon.png   180 px, the home screen of an iPhone or an iPad
  icon-192.png, icon-512.png, manifest.json   the home screen of an Android phone
*/

import fs from 'fs'
import path from 'path'
import { execFileSync } from 'child_process'
import { fileURLToPath } from 'url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const folder = path.join(root, 'docs', 'web-app', 'static', 'images', 'favicon')
const PAPER = '#fbfaf7'

// The first of the red letters
const letter = fs.readFileSync(path.join(folder, '..', 'logo.svg'), 'utf8')
  .match(/<g fill="(#ee5253)">\s*<path d="([^"]+)"/)
if (!letter) {
  throw new Error('there is no red M in logo.svg')
}
const [ , red, outline ] = letter
// Where it is in the logo
const LETTER_BOX = '0 7.5 106 96.5'

const icon = ({ background = '', size }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${background}<svg x="${(64 - size) / 2}" y="${(64 - size) / 2}" width="${size}" height="${size}" viewBox="${LETTER_BOX}"><path fill="${red}" d="${outline}"/></svg></svg>\n`

// Red is seen on a light tab bar and on a dark one, so it needs nothing under it
const tabIcon = icon({ size: 62 })
// A phone cuts the corners itself, and shows black where there is nothing
const homeScreenIcon = icon({ background: `<rect width="64" height="64" fill="${PAPER}"/>`, size: 40 })

const render = (svg, size) => execFileSync('rsvg-convert', [ '-w', String(size), '-h', String(size) ], { input: svg })

// An .ico is a header, a directory entry for each size, and the pictures one
// after another; they can be PNGs as they are.
function icoOf(pictures) {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(pictures.length, 4)
  let offset = 6 + pictures.length * 16
  const entries = pictures.map(({ size, png }) => {
    const entry = Buffer.alloc(16)
    entry[0] = size
    entry[1] = size
    entry.writeUInt16LE(1, 4)
    entry.writeUInt16LE(32, 6)
    entry.writeUInt32LE(png.length, 8)
    entry.writeUInt32LE(offset, 12)
    offset += png.length
    return entry
  })
  return Buffer.concat([ header, ...entries, ...pictures.map(({ png }) => png) ])
}

const files = {
  'favicon.svg': tabIcon,
  'favicon.ico': icoOf([ 16, 32, 48 ].map((size) => ({ size, png: render(tabIcon, size) }))),
  'apple-touch-icon.png': render(homeScreenIcon, 180),
  'icon-192.png': render(homeScreenIcon, 192),
  'icon-512.png': render(homeScreenIcon, 512),
  'manifest.json': `${JSON.stringify({
    name: 'MuSemantiQ',
    short_name: 'MuSemantiQ',
    start_url: '/',
    display: 'browser',
    background_color: PAPER,
    theme_color: PAPER,
    icons: [ 192, 512 ].map((size) => ({ src: `/images/favicon/icon-${size}.png`, sizes: `${size}x${size}`, type: 'image/png' }))
  }, null, 2)}\n`
}

fs.mkdirSync(folder, { recursive: true })
for (const [ name, content ] of Object.entries(files)) {
  fs.writeFileSync(path.join(folder, name), content)
  console.log(`wrote ${path.relative(root, path.join(folder, name))}`)
}
