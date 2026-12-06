#!/usr/bin/env node

/**
 * What the three apps of this repository (browser-app, dev-tools, docs) need of
 * src/ under their static/js/msq/:
 *
 *   worker/     the whole engine, imports rewritten to /js/msq/worker/… URLs
 *               from "worker.importmap" in package.json
 *   language/   src/language as it is, for parsing on the page
 *
 * Every app's npm script runs this before it starts, and watch:src reruns it.
 * To get only the worker, for a page of your own, use create-msq-worker.js.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(__dirname, '..')

// Read package.json
const packageJson = JSON.parse(
  fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf-8')
)

// Get worker import map config
const workerImportMap = packageJson['worker.importmap']
if (!workerImportMap) {
  throw new Error('Missing "worker.importmap" in package.json')
}

// Source and output directories
const srcDir = path.join(projectRoot, 'src')

/*
  Both browser apps run MuSemantiQ inside a module worker, where import maps do
  not apply, so each needs its own copy of src/ with the specifiers rewritten to
  real URLs. They get the same tree, written twice, so the watcher keeps both in
  step without knowing there is more than one.
*/
const outDirs = [
  'browser-app/web-app/static/js/msq/worker',
  'dev-tools/web-app/static/js/msq/worker',
  'docs/web-app/static/js/msq/worker'
].map((relative) => path.join(projectRoot, relative))

/*
  The page needs the language too — the editor colours what is typed by parsing
  it, on the main thread, between a keystroke and the next paint. So src/language
  is written out a second time, beside the worker rather than inside it:

    js/msq/language/   the parser, for the page
    js/msq/worker/     the whole engine, for the worker

  Nothing in src/language imports outside itself, so this copy needs no rewriting
  at all: its `#msq/language/…` specifiers are resolved by the page's import map.
  That is also why it is a copy and not the worker's — a module worker gets no
  import map, so the worker's tree has to have those specifiers rewritten, and a
  rewritten module is no use to the page.
*/
const languageDir = path.join(srcDir, 'language')
const languageOutDirs = [
  'browser-app/web-app/static/js/msq/language',
  'dev-tools/web-app/static/js/msq/language',
  'docs/web-app/static/js/msq/language'
].map((relative) => path.join(projectRoot, relative))

// Create output directories
for (const outDir of [ ...outDirs, ...languageOutDirs ]) {
  if (fs.existsSync(outDir)) {
    fs.rmSync(outDir, { recursive: true })
  }
  fs.mkdirSync(outDir, { recursive: true })
}

/**
 * Build import map for resolution
 * From: { "#msq": "/js/msq/worker" }
 * To: { "#msq/": "/js/msq/worker/" }
 */
function buildResolutionMap(importMapConfig) {
  const map = {}
  for (const [alias, resolved] of Object.entries(importMapConfig)) {
    // Add both with and without trailing slash
    if (!alias.endsWith('/')) {
      map[alias + '/'] = resolved + '/'
      map[alias] = resolved
    }
  }
  return map
}

const resolutionMap = buildResolutionMap(workerImportMap)

/**
 * Resolve a specifier using the import map
 */
function resolveSpecifier(specifier, map) {
  // Exact match
  if (map[specifier]) {
    return map[specifier]
  }

  // Prefix match (e.g., '#msq/' matches '#msq/api.js')
  for (const [alias, resolved] of Object.entries(map)) {
    if (alias.endsWith('/') && specifier.startsWith(alias)) {
      return specifier.replace(alias, resolved)
    }
  }

  return specifier
}

/**
 * Rewrite imports in code
 */
function rewriteImports(code, map) {
  const patterns = [
    /import\s+[\s\S]+?\s+from\s+['"]([^'"]+)['"]/g,    // import { x } from '...' (multiline)
    /import\s+['"]([^'"]+)['"]/g,                      // import '...' (side-effect)
    /import\s*\(\s*['"]([^'"]+)['"]\s*\)/g,            // import('...') (dynamic import)
    /export\s+[\s\S]+?\s+from\s+['"]([^'"]+)['"]/g,    // export { x } from '...'
  ]

  let rewritten = code

  for (const pattern of patterns) {
    rewritten = rewritten.replace(pattern, (match, specifier) => {
      const resolved = resolveSpecifier(specifier, map)

      if (resolved !== specifier) {
        return match.replace(specifier, resolved)
      }

      return match
    })
  }

  return rewritten
}

/*
  src/omr/model holds the recognition models and the libraries that run them
  (npm run omr:fetch-models). The apps serve it as it is, through the
  static/omr-model link setup-symlinks.js makes, so it is not copied.
*/
const omrModelDir = path.join(srcDir, 'omr', 'model')

/**
 * Process all files recursively
 */
function processDirectory(dir, outBaseDir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true })

  for (const entry of entries) {
    const srcPath = path.join(dir, entry.name)
    const outPath = path.join(outBaseDir, entry.name)
    if (srcPath === omrModelDir) {
      continue
    }

    if (entry.isDirectory()) {
      // Create directory in output
      fs.mkdirSync(outPath, { recursive: true })
      // Recursively process directory
      processDirectory(srcPath, outPath)
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      // Read file
      let code = fs.readFileSync(srcPath, 'utf-8')

      // Rewrite imports
      code = rewriteImports(code, resolutionMap)

      // Write to output
      fs.writeFileSync(outPath, code, 'utf-8')
    } else if (entry.isFile() && /\.(otf|ttf|txt)$/i.test(entry.name)) {
      // The font files (and their license) are not code: copy them as they are,
      // so drawer/font in the worker mirrors src/drawer/font.
      fs.copyFileSync(srcPath, outPath)
    }
  }
}

/**
 * Copy a directory of modules as they are, specifiers untouched.
 */
function copyDirectory(dir, outBaseDir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const srcPath = path.join(dir, entry.name)
    const outPath = path.join(outBaseDir, entry.name)

    if (entry.isDirectory()) {
      fs.mkdirSync(outPath, { recursive: true })
      copyDirectory(srcPath, outPath)
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      fs.copyFileSync(srcPath, outPath)
    }
  }
}

try {
  for (const outDir of outDirs) {
    processDirectory(srcDir, outDir)
    console.log(`[copy-msq-into-apps] Output: ${outDir}`)
  }
  for (const languageOutDir of languageOutDirs) {
    copyDirectory(languageDir, languageOutDir)
    console.log(`[copy-msq-into-apps] Output: ${languageOutDir}`)
  }
  console.log(`[copy-msq-into-apps] Successfully processed ${srcDir}`)
} catch (error) {
  console.error('[copy-msq-into-apps] Error:', error.message)
  process.exit(1)
}
