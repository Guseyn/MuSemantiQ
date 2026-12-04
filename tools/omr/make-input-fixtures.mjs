#!/usr/bin/env node

/**
 * Writes the picture fixtures of the OMR input tests, in test/omr-tests/input/:
 *
 *   - PNG files in every colour type, bit depth and interlacing PNG has, with
 *     transparency and all five row filters, written by the small encoder
 *     below;
 *   - JPEG files, baseline, progressive, gray and colour, written by `cjpeg`
 *     (libjpeg), and JPEG and PNG files with each EXIF orientation;
 *   - expected/<name>.pgm, what each one has to decode to. For a PNG it is
 *     worked out here from the values written, not by decoding, so the decoder
 *     is checked against something it did not make. A JPEG is lossy: its
 *     expected image is the picture it was made from, and fixtures.json gives
 *     how far, on average, the decoded one may be from it.
 *
 * All of them show the same 61×47 picture, with an "F" in it, so that a turn or
 * a mirror shows. Odd sizes, so that packed bits and interlace passes end
 * mid-byte and mid-step.
 *
 *   node tools/omr/make-input-fixtures.mjs
 *
 * Needs `cjpeg` on the PATH (libjpeg or libjpeg-turbo). The output is the same
 * on every run with the same cjpeg.
 */

import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { execFileSync } from 'node:child_process'

const OUT = 'test/omr-tests/input'
const WIDTH = 61
const HEIGHT = 47

fs.mkdirSync(`${OUT}/expected`, { recursive: true })
const fixtures = []

// ------------------------------------------------------------------ the picture

/** Gray 0..255 at (x, y): a gradient, bars, and a black "F" on white. */
function grayAt (x, y) {
  const inF = (x >= 10 && x < 14 && y >= 8 && y < 40) || (y >= 8 && y < 12 && x >= 10 && x < 34) || (y >= 22 && y < 26 && x >= 10 && x < 28)
  if (inF) {
    return 0
  }
  if (y >= 42) {
    return Math.round(x * 255 / (WIDTH - 1))
  }
  if (x >= 44 && x < 56) {
    return [ 30, 90, 150, 210 ][Math.floor(y / 11) % 4]
  }
  return 255
}
/** A colour at (x, y) whose gray is not simply one of its channels. */
function colourAt (x, y) {
  const gray = grayAt(x, y)
  if (gray === 255) {
    return [ 255, 255, 255 ]
  }
  return [ gray, Math.min(255, gray + 40), Math.max(0, gray - 60) ]
}
const luma = (r, g, b) => (r * 19595 + g * 38470 + b * 7471 + 0x8000) >> 16
const onWhite = (gray, alpha) => Math.round((gray * alpha + 255 * (255 - alpha)) / 255)
const picture = (at) => Array.from({ length: HEIGHT }, (_, y) => Array.from({ length: WIDTH }, (_, x) => at(x, y)))

// ------------------------------------------------------------------ PNG writing

let crcTable = null
function crc32 (bytes) {
  if (!crcTable) {
    crcTable = Array.from({ length: 256 }, (_, n) => {
      let c = n
      for (let k = 0; k < 8; k++) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
      }
      return c >>> 0
    })
  }
  let crc = 0xffffffff
  for (const byte of bytes) {
    crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}
function chunk (type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const body = Buffer.concat([ Buffer.from(type, 'latin1'), Buffer.from(data) ])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([ length, body, crc ])
}

/*
  Rows of samples (one array of channel values per pixel) packed at a bit depth
  and filtered, the filter of each row taken in turn from 0 to 4.
*/
function packRows (rows, bitDepth, channels, filterOffset) {
  const bytesPerPixel = Math.max(1, (channels * bitDepth) >> 3)
  const packed = rows.map((row) => {
    const stride = Math.ceil(row.length * channels * bitDepth / 8)
    const bytes = new Uint8Array(stride)
    let bit = 0
    for (const pixel of row) {
      for (const value of pixel) {
        if (bitDepth === 16) {
          bytes[bit >> 3] = value >> 8
          bytes[(bit >> 3) + 1] = value & 0xff
        } else if (bitDepth === 8) {
          bytes[bit >> 3] = value
        } else {
          bytes[bit >> 3] |= value << (8 - bitDepth - (bit & 7))
        }
        bit += bitDepth
      }
    }
    return bytes
  })
  const out = []
  packed.forEach((bytes, index) => {
    const filter = (index + filterOffset) % 5
    const previous = index > 0 ? packed[index - 1] : new Uint8Array(bytes.length)
    out.push(filter)
    for (let i = 0; i < bytes.length; i++) {
      const left = i >= bytesPerPixel ? bytes[i - bytesPerPixel] : 0
      const up = previous[i]
      const upLeft = i >= bytesPerPixel ? previous[i - bytesPerPixel] : 0
      const paeth = () => {
        const p = left + up - upLeft
        const a = Math.abs(p - left)
        const b = Math.abs(p - up)
        const c = Math.abs(p - upLeft)
        return a <= b && a <= c ? left : (b <= c ? up : upLeft)
      }
      const predicted = [ 0, left, up, (left + up) >> 1, paeth() ][filter]
      out.push((bytes[i] - predicted) & 0xff)
    }
  })
  return out
}

const ADAM7 = [ [ 0, 0, 8, 8 ], [ 4, 0, 8, 8 ], [ 0, 4, 4, 8 ], [ 2, 0, 4, 4 ], [ 0, 2, 2, 4 ], [ 1, 0, 2, 2 ], [ 0, 1, 1, 2 ] ]

function writePng (name, { colorType, bitDepth, samples, interlace = false, palette = null, transparency = null, exif = null }) {
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[colorType]
  let data = []
  if (interlace) {
    ADAM7.forEach(([ x0, y0, dx, dy ], pass) => {
      const rows = []
      for (let y = y0; y < HEIGHT; y += dy) {
        const row = []
        for (let x = x0; x < WIDTH; x += dx) {
          row.push(samples[y][x])
        }
        if (row.length > 0) {
          rows.push(row)
        }
      }
      if (rows.length > 0) {
        data = data.concat(packRows(rows, bitDepth, channels, pass))
      }
    })
  } else {
    data = packRows(samples, bitDepth, channels, 0)
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(WIDTH, 0)
  header.writeUInt32BE(HEIGHT, 4)
  header[8] = bitDepth
  header[9] = colorType
  header[12] = interlace ? 1 : 0
  const compressed = zlib.deflateSync(Buffer.from(data), { level: 9 })
  // The image data is split over two IDAT chunks, as encoders do with large images.
  const half = Math.floor(compressed.length / 2)
  fs.writeFileSync(`${OUT}/${name}.png`, Buffer.concat([
    Buffer.from([ 137, 80, 78, 71, 13, 10, 26, 10 ]),
    chunk('IHDR', header),
    ...(palette ? [ chunk('PLTE', Buffer.from(palette.flat())) ] : []),
    ...(transparency ? [ chunk('tRNS', Buffer.from(transparency)) ] : []),
    ...(exif ? [ chunk('eXIf', exif) ] : []),
    chunk('IDAT', compressed.subarray(0, half)),
    chunk('IDAT', compressed.subarray(half)),
    chunk('IEND', Buffer.alloc(0))
  ]))
}

function writePgm (file, grays) {
  fs.writeFileSync(file, Buffer.concat([
    Buffer.from(`P5\n${grays[0].length} ${grays.length}\n255\n`, 'latin1'),
    Buffer.from(grays.flat())
  ]))
}
function writePpm (file, colours) {
  fs.writeFileSync(file, Buffer.concat([
    Buffer.from(`P6\n${colours[0].length} ${colours.length}\n255\n`, 'latin1'),
    Buffer.from(colours.flat(2))
  ]))
}

function png (name, description, options, expected) {
  writePng(name, options)
  writePgm(`${OUT}/expected/${name}.pgm`, expected)
  fixtures.push({ name: `${name}.png`, description, expected: `${name}.pgm`, maxMeanDifference: 0 })
}

// ------------------------------------------------------------------ PNG fixtures

const gray = picture(grayAt)
const colour = picture(colourAt)
const quantize = (value, bits) => Math.round(value * ((1 << bits) - 1) / 255)
const expand = (sample, bits) => Math.round(sample * 255 / ((1 << bits) - 1))

for (const bits of [ 1, 2, 4, 8 ]) {
  for (const interlace of [ false, true ]) {
    const name = `png-gray-${bits}bit${interlace ? '-interlaced' : ''}`
    png(name, `gray, ${bits}-bit${interlace ? ', interlaced' : ''}`,
      { colorType: 0, bitDepth: bits, interlace, samples: gray.map((row) => row.map((v) => [ quantize(v, bits) ])) },
      gray.map((row) => row.map((v) => expand(quantize(v, bits), bits))))
  }
}
png('png-gray-16bit', 'gray, 16-bit (read by its high byte)',
  { colorType: 0, bitDepth: 16, samples: gray.map((row, y) => row.map((v, x) => [ v * 256 + ((x * 7 + y * 3) % 256) ])) },
  gray)
png('png-gray-8bit-transparent-colour', 'gray, 8-bit, the gray of the bars 90 transparent (tRNS)',
  { colorType: 0, bitDepth: 8, transparency: [ 0, 90 ], samples: gray.map((row) => row.map((v) => [ v ])) },
  gray.map((row) => row.map((v) => (v === 90 ? 255 : v))))
png('png-rgb-8bit', 'RGB, 8-bit',
  { colorType: 2, bitDepth: 8, samples: colour },
  colour.map((row) => row.map(([ r, g, b ]) => luma(r, g, b))))
png('png-rgb-16bit-interlaced', 'RGB, 16-bit, interlaced',
  { colorType: 2, bitDepth: 16, interlace: true, samples: colour.map((row) => row.map((c) => c.map((v) => v * 257))) },
  colour.map((row) => row.map(([ r, g, b ]) => luma(r, g, b))))
png('png-rgb-8bit-transparent-colour', 'RGB, 8-bit, one colour transparent (tRNS)',
  { colorType: 2, bitDepth: 8, transparency: [ 0, 0, 0, 255, 0, 0 ], samples: colour.map((row) => row.map((c) => (c[0] === 0 && c[1] === 40 ? [ 0, 255, 0 ] : c))) },
  colour.map((row) => row.map(([ r, g, b ]) => (r === 0 && g === 40 ? 255 : luma(r, g, b)))))
{
  const alphaAt = (x) => Math.round(x * 255 / (WIDTH - 1))
  png('png-gray-alpha-8bit', 'gray and alpha, 8-bit (alpha rising left to right, on white)',
    { colorType: 4, bitDepth: 8, samples: gray.map((row) => row.map((v, x) => [ v, alphaAt(x) ])) },
    gray.map((row) => row.map((v, x) => onWhite(v, alphaAt(x)))))
  png('png-gray-alpha-16bit', 'gray and alpha, 16-bit',
    { colorType: 4, bitDepth: 16, samples: gray.map((row) => row.map((v, x) => [ v * 257, alphaAt(x) * 257 ])) },
    gray.map((row) => row.map((v, x) => onWhite(v, alphaAt(x)))))
  png('png-rgba-8bit-interlaced', 'RGBA, 8-bit, interlaced',
    { colorType: 6, bitDepth: 8, interlace: true, samples: colour.map((row) => row.map((c, x) => [ ...c, alphaAt(x) ])) },
    colour.map((row) => row.map(([ r, g, b ], x) => onWhite(luma(r, g, b), alphaAt(x)))))
  png('png-rgba-16bit', 'RGBA, 16-bit',
    { colorType: 6, bitDepth: 16, samples: colour.map((row) => row.map((c, x) => [ ...c.map((v) => v * 257), alphaAt(x) * 257 ])) },
    colour.map((row) => row.map(([ r, g, b ], x) => onWhite(luma(r, g, b), alphaAt(x)))))
}
for (const bits of [ 1, 2, 4, 8 ]) {
  // A palette of the picture's colours, as many as the bit depth allows; the rest go to the nearest gray.
  const used = [ ...new Set(colour.flat().map((c) => c.join(','))) ].map((key) => key.split(',').map(Number))
  const palette = used.slice(0, 1 << bits)
  const nearest = (c) => palette.reduce((best, p, index) => {
    const distance = Math.abs(luma(...p) - luma(...c))
    return distance < best.distance ? { index, distance } : best
  }, { index: 0, distance: Infinity }).index
  const transparency = palette.map((_, index) => (index === 1 ? 128 : 255))
  png(`png-palette-${bits}bit${bits === 4 ? '-interlaced' : ''}`, `palette, ${bits}-bit, the second colour half transparent${bits === 4 ? ', interlaced' : ''}`,
    { colorType: 3, bitDepth: bits, interlace: bits === 4, palette, transparency, samples: colour.map((row) => row.map((c) => [ nearest(c) ])) },
    colour.map((row) => row.map((c) => {
      const index = nearest(c)
      return onWhite(luma(...palette[index]), transparency[index])
    })))
}

// ------------------------------------------------------------------ orientation

/** The TIFF structure of EXIF data holding only an orientation, big-endian. */
function exifWithOrientation (orientation) {
  const tiff = Buffer.alloc(26)
  tiff.write('MM', 0, 'latin1')
  tiff.writeUInt16BE(42, 2)
  tiff.writeUInt32BE(8, 4)
  tiff.writeUInt16BE(1, 8)
  tiff.writeUInt16BE(0x0112, 10)
  tiff.writeUInt16BE(3, 12)
  tiff.writeUInt32BE(1, 14)
  tiff.writeUInt16BE(orientation, 18)
  tiff.writeUInt32BE(0, 22)
  return tiff
}
/*
  What to store so that, turned as an EXIF orientation says, the picture is
  upright: for each orientation, where the stored pixel (x, y) comes from in
  the upright picture.
*/
function storedFor (orientation, upright) {
  const height = upright.length
  const width = upright[0].length
  const sideways = orientation >= 5
  const storedWidth = sideways ? height : width
  const storedHeight = sideways ? width : height
  return Array.from({ length: storedHeight }, (_, y) => Array.from({ length: storedWidth }, (_, x) => {
    const [ ux, uy ] = {
      1: [ x, y ],
      2: [ width - 1 - x, y ],
      3: [ width - 1 - x, height - 1 - y ],
      4: [ x, height - 1 - y ],
      5: [ y, x ],
      6: [ width - 1 - y, x ],
      7: [ width - 1 - y, height - 1 - x ],
      8: [ y, height - 1 - x ]
    }[orientation]
    return upright[uy][ux]
  }))
}

writePgm(`${OUT}/expected/picture.pgm`, gray)
writePgm(`${OUT}/expected/picture-colour.pgm`, colour.map((row) => row.map(([ r, g, b ]) => luma(r, g, b))))

function cjpeg (name, source, args) {
  const input = path.join(OUT, `.${name}.source`)
  if (source[0][0].length === 3) {
    writePpm(input, source)
  } else {
    writePgm(input, source)
  }
  execFileSync('cjpeg', [ ...args, '-outfile', `${OUT}/${name}.jpg`, input ])
  fs.rmSync(input)
}
/** A JPEG file with an APP1 Exif segment put right after its start marker. */
function addExif (name, orientation) {
  const file = `${OUT}/${name}.jpg`
  const jpeg = fs.readFileSync(file)
  const body = Buffer.concat([ Buffer.from('Exif\0\0', 'latin1'), exifWithOrientation(orientation) ])
  const header = Buffer.from([ 0xff, 0xe1, (body.length + 2) >> 8, (body.length + 2) & 0xff ])
  fs.writeFileSync(file, Buffer.concat([ jpeg.subarray(0, 2), header, body, jpeg.subarray(2) ]))
}

const jpeg = (name, description, source, args, expected, maxMeanDifference, orientation = null) => {
  cjpeg(name, source, args)
  if (orientation) {
    addExif(name, orientation)
  }
  fixtures.push({ name: `${name}.jpg`, description, expected, maxMeanDifference })
}
jpeg('jpeg-gray-baseline', 'gray, baseline', gray, [ '-quality', '95', '-grayscale' ], 'picture.pgm', 2)
jpeg('jpeg-colour-baseline', 'colour, baseline, 4:2:0', colour, [ '-quality', '95', '-sample', '2x2' ], 'picture-colour.pgm', 2)
jpeg('jpeg-colour-progressive', 'colour, progressive, 4:4:4', colour, [ '-quality', '95', '-progressive', '-sample', '1x1' ], 'picture-colour.pgm', 2)
for (let orientation = 2; orientation <= 8; orientation++) {
  jpeg(`jpeg-exif-orientation-${orientation}`, `gray, stored turned, EXIF orientation ${orientation}`,
    storedFor(orientation, gray), [ '-quality', '95', '-grayscale' ], 'picture.pgm', 2, orientation)
}
{
  const stored = storedFor(6, gray)
  const name = 'png-exif-orientation-6'
  const width = stored[0].length
  const height = stored.length
  // writePng writes WIDTH × HEIGHT; this one is stored sideways, so it is written by hand.
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = 0
  fs.writeFileSync(`${OUT}/${name}.png`, Buffer.concat([
    Buffer.from([ 137, 80, 78, 71, 13, 10, 26, 10 ]),
    chunk('IHDR', header),
    chunk('eXIf', exifWithOrientation(6)),
    chunk('IDAT', zlib.deflateSync(Buffer.from(packRows(stored.map((row) => row.map((v) => [ v ])), 8, 1, 0)))),
    chunk('IEND', Buffer.alloc(0))
  ]))
  fixtures.push({ name: `${name}.png`, description: 'gray, stored turned, EXIF orientation 6 in an eXIf chunk', expected: 'picture.pgm', maxMeanDifference: 0 })
}

fs.writeFileSync(`${OUT}/fixtures.json`, `${JSON.stringify(fixtures, null, 2)}\n`)
process.stdout.write(`Wrote ${fixtures.length} pictures to ${OUT}\n`)
