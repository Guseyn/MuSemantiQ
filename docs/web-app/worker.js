import fs from 'fs'
import path from 'path'

import server from '#docs-nodes/server.js'
import app from '#docs-nodes/app.js'
import src from '#docs-nodes/src.js'
import runtime from '#docs-nodes/runtime.js'
import endpoint from '#docs-nodes/endpoint.js'
import seoEndpoints from '#docs-web-app/seo/seoRoutes.js'
import analyticsEndpoints from '#docs-web-app/api/analytics/routes.js'

const baseFolder = path.join('docs', 'web-app', 'static')
const notFound = './docs/web-app/static/html/404.html'
// Assets are cached as the env file says when their URLs carry ?v= hashes (useCache,
// see primary.js); the pages are always revalidated
const assetsCacheControl = (runtime.config.useCache && runtime.config.cacheControl) || 'no-cache'

/*
  Every /docs/... URL is the same file. The shell reads location.pathname and
  renders the page the sitemap names, so the reader gets real URLs — one per
  page, linkable and reloadable — without a build step generating a page each.

  A mapper rather than a rewrite because `nodes` has no rewrite: what a static
  mount serves is whatever path its mapper returns, so returning one constant
  path is how a shell is served under many URLs.
*/
const docsShell = path.join(baseFolder, 'html', 'docs.html')

/*
  An address that names no page still gets the shell, which says so to the
  reader, but with the status 404: with 200, search engines would keep pages that
  were removed or never existed. A page exists when its markdown does, and a
  section when its folder does (md/landing is the landing page's, not a section).
  For one that doesn't, the mapper returns the markdown's path, which is missing,
  and the mount answers with its fileNotFound, the same shell.

  /docs and /docs/<section> open the first page (pageByPath in sitemap.js).
*/
const mdFolder = path.join(baseFolder, 'md')
const noSuchPage = path.join(mdFolder, 'no-such-page')

function docsShellPath(requestUrl) {
  const [root, section, page] = requestUrl.split('?')[0].split('/').filter((part) => part !== '')
  if (root !== 'docs' || section === 'landing') {
    return noSuchPage
  }
  const names = [section, page].filter((part) => part !== undefined)
  if (!names.every((name) => /^[a-z0-9-]+$/.test(name))) {
    return noSuchPage
  }
  const source = path.join(mdFolder, ...names) + (page === undefined ? '' : '.md')
  return fs.existsSync(source) ? docsShell : noSuchPage
}

/*
  Feature flags, from `features` in env/<ENV>.json, for example { "name": false },
  hide a part of the site that isn't ready to put in front of readers yet.

  The pages learn them from /js/features.js, a classic script each page loads in
  its head, before anything is drawn. It sets the flags as window.docsFeatures,
  and the ones that are on as <html data-features="…">, which /css/features.css
  reads to hide what belongs to a feature that is off. Off is the default: a flag
  missing from the env file, or a page that couldn't load the script, shows less,
  never something hidden.
*/
const features = runtime.config.features || {}
const featureIsOn = (name) => features[name] === true

const featuresScript = [
  `window.docsFeatures = Object.freeze(${JSON.stringify(features)})`,
  `document.documentElement.setAttribute('data-features', ${JSON.stringify(
    Object.keys(features).filter(featureIsOn).join(' ')
  )})`,
  ''
].join('\n')

function serveFeatures({ stream }) {
  stream.respond({
    ':status': 200,
    'content-type': 'text/javascript; charset=utf-8',
    'cache-control': 'no-cache'
  })
  stream.end(featuresScript)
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
    // indexFile is served by seoEndpoints below (deployer SEO), so "/" gets a prerendered snapshot for crawlers
    api: [
      ...analyticsEndpoints(),
      ...seoEndpoints({ indexFile: './docs/web-app/static/html/index.html' }),
      endpoint(/^\/js\/features\.js(\?.*)?$/, 'GET', serveFeatures),
      ...eDevApi
    ],
    static: [
      // Browsers and crawlers ask for it here, whatever the page links to
      src(/^\/favicon\.ico(\?.*)?$/, {
        mapper: () => path.join(baseFolder, 'images', 'favicon', 'favicon.ico'),
        cacheControl: 'no-cache',
        fileNotFound: notFound
      }),
      src(/^\/docs/, {
        mapper: docsShellPath,
        useGzip: true,
        cacheControl: 'no-cache',
        fileNotFound: docsShell
      }),
      /*
        `md` is the documentation itself, fetched by the shell's e-markdown one
        page at a time. It is served as text/plain — `nodes` has no mime entry
        for .md — which is what e-markdown wants anyway.

        A page the sitemap lists but nobody has written yet gets a markdown file
        of its own rather than the 404 page: e-markdown renders whatever body
        comes back, whatever the status, so that body has to read as a page.
      */
      src(/^\/md/, {
        baseFolder,
        useGzip: true,
        // cached like the assets: the pages fetch it with ?v= (md-versions.js, primary.js);
        // a page not written yet has no ?v=, so it gets a new URL once it is
        cacheControl: assetsCacheControl,
        fileNotFound: path.join(baseFolder, 'md', 'not-written-yet.md')
      }),
      src(/^\/(css|js|images|font|magenta-sound-font)/, {
        baseFolder,
        useGzip: true,
        cacheControl: assetsCacheControl,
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
