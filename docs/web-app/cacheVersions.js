import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import runtime from '#docs-nodes/runtime.js'
import updateCacheVersionsInUrls from '#docs-nodes/updateCacheVersionsInUrls.js'

/*
  Caching (useCache in the env file, on in prod): at start (primary.js) and
  after a git pull (pull.js, run by the deploy's git-pull script), every
  local URL in the pages and markdown, and every import in the JS trees listed in
  package.json's jsFileEntriesForCacheUpdates, gets ?v=<hash of the file>. The
  assets can then be cached for long (cacheControl in the env file, see
  worker.js): a changed file gets a new URL. It rewrites files of the checkout,
  so it never runs locally; on the server each deploy resets them first.

  The documentation's markdown URLs are built in the browser (sitemap.js), so
  they get their ?v= from md-versions.js, written between two passes: the first
  versions the URLs inside the markdown (so its hashes are final), the second
  carries md-versions.js's new hash up its importers (sitemap.js, docs.js, the
  page). A second pass changes nothing else.
*/

const staticFolder = 'docs/web-app/static'
const mdFolder = path.join(staticFolder, 'md')
const mdVersionsFile = path.join(staticFolder, 'js', 'docs', 'md-versions.js')

/** "<section>/<page>" → the first 8 hex of the sha256 of every markdown file */
function mdVersions(folder = mdFolder, versions = {}) {
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    const file = path.join(folder, entry.name)
    if (entry.isDirectory()) {
      mdVersions(file, versions)
    } else if (entry.name.endsWith('.md')) {
      const ref = path.relative(mdFolder, file).slice(0, -'.md'.length).split(path.sep).join('/')
      versions[ref] = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 8)
    }
  }
  return versions
}

/*
  A link in the static folder whose target a deploy deleted: git doesn't track
  these links, so its reset leaves them behind, and the walk below can't read
  one. Only links are removed, and only ones that point at nothing.
*/
function removeBrokenLinks() {
  for (const entry of fs.readdirSync(staticFolder, { withFileTypes: true })) {
    const link = path.join(staticFolder, entry.name)
    if (entry.isSymbolicLink() && !fs.existsSync(link)) {
      fs.rmSync(link, { force: true })
      runtime.log(`✓ Removed a link to a folder that is gone: ${link}`)
    }
  }
}

/** Versions the static files' URLs (see above); runtime.log must be set up */
export default async function updateDocsCacheVersions() {
  removeBrokenLinks()
  await updateCacheVersionsInUrls(staticFolder)
  const versions = mdVersions()
  fs.writeFileSync(mdVersionsFile, `// Written by cacheVersions.js (caching on)\nexport default ${JSON.stringify(versions, null, 2)}\n`)
  runtime.log(`✓ ${Object.keys(versions).length} markdown versions written to ${mdVersionsFile}`)
  await updateCacheVersionsInUrls(staticFolder)
}
