import fs from 'fs'
import path from 'path'

import server from '#docs-nodes/server.js'
import app from '#docs-nodes/app.js'
import src from '#docs-nodes/src.js'
import runtime from '#docs-nodes/runtime.js'

const baseFolder = path.join('docs', 'web-app', 'static')
const notFound = './docs/web-app/static/html/404.html'

/*
  Every /docs/... URL is the same file. The shell reads location.pathname and
  renders the page the sitemap names, so the reader gets real URLs — one per
  page, linkable and reloadable — without a build step generating a page each.

  A mapper rather than a rewrite because `nodes` has no rewrite: what a static
  mount serves is whatever path its mapper returns, so returning one constant
  path is how a shell is served under many URLs.
*/
const docsShell = path.join(baseFolder, 'html', 'docs.html')

function docsShellPath() {
  return docsShell
}

/*
  The sheet music reader, on a page of its own so it can take the whole window.
  Anchored, so it doesn't also take /recognition-anything, or /omr-model.
*/
const recognitionPage = path.join(baseFolder, 'html', 'recognition.html')

function recognitionPagePath() {
  return recognitionPage
}

/*
  e-dev: open a page with ?dev=true and Alt + click any element to open its line
  in the editor. Its endpoints serve html with source locations and start the
  editor, so they exist only locally (they also refuse anyone but localhost).
  The copy is vendored by docs:e-dev:update and gitignored, so a checkout
  without it still serves the docs, just without dev mode. Its settings are
  `eDev` in env/local.json.
*/
const eDevRoutes = './docs/web-app/api/e-dev/routes.js'
const eDevApi = process.env.ENV === 'local' && fs.existsSync(eDevRoutes)
  ? (await import(path.resolve(eDevRoutes))).default(runtime.config)
  : []

server(
  app({
    indexFile: './docs/web-app/static/html/index.html',
    api: eDevApi,
    static: [
      src(/^\/docs/, {
        mapper: docsShellPath,
        useGzip: true,
        cacheControl: 'no-cache',
        fileNotFound: notFound
      }),
      /*
        `md` is the documentation itself, fetched by the shell's e-markdown one
        page at a time. It is served as text/plain — `nodes` has no mime entry
        for .md — which is what e-markdown wants anyway.

        A page the sitemap lists but nobody has written yet gets a markdown file
        of its own rather than the 404 page: e-markdown renders whatever body
        comes back, whatever the status, so that body has to read as a page.
      */
      src(/^\/recognition\/?(\?.*)?$/, {
        mapper: recognitionPagePath,
        useGzip: true,
        cacheControl: 'no-cache',
        fileNotFound: notFound
      }),
      src(/^\/md/, {
        baseFolder,
        useGzip: true,
        cacheControl: 'no-cache',
        fileNotFound: path.join(baseFolder, 'md', 'not-written-yet.md')
      }),
      src(/^\/(css|js|images|font|magenta-sound-font|omr-model)/, {
        baseFolder,
        useGzip: true,
        cacheControl: 'no-cache',
        fileNotFound: notFound
      }),
      src(/^\/html/, {
        baseFolder,
        useGzip: true,
        cacheControl: 'no-cache',
        fileNotFound: notFound
      })
    ]
  })
)()

runtime.log(`${'→'} docs on https://${runtime.config.host}:${runtime.config.port}`)
