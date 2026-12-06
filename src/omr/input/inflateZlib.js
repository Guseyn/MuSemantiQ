'use strict'

/**
 * Bytes compressed with zlib (deflate with its two-byte header and checksum,
 * as in PNG), uncompressed. It uses `DecompressionStream`, which browsers and
 * Node.js both have, so nothing here depends on where it runs.
 */
export default async function inflateZlib (bytes) {
  const stream = new Blob([ bytes ]).stream().pipeThrough(new DecompressionStream('deflate'))
  try {
    return new Uint8Array(await new Response(stream).arrayBuffer())
  } catch (error) {
    throw new Error(`The compressed image data is damaged: ${error.message}`)
  }
}
