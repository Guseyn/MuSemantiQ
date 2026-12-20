import runtime from '#docs-nodes/runtime.js'
import updateCacheVersionsInUrls from '#docs-nodes/updateCacheVersionsInUrls.js'

/*
  Caching (useCache in the env file, on in prod): before the workers start, every
  local URL in the pages and markdown, and every import in the JS trees listed in
  package.json's jsFileEntriesForCacheUpdates, gets ?v=<hash of the file>. The
  assets can then be cached for long (cacheControl in the env file, see
  worker.js): a changed file gets a new URL. It rewrites files of the checkout,
  so it never runs locally; on the server the next deploy resets them.

  js/msq is left out of jsFileEntriesForCacheUpdates: its import trees are too
  big for the walk (it runs out of memory), so worker.js serves it no-cache.
*/
if (runtime.config.useCache) {
  await updateCacheVersionsInUrls('docs/web-app/static')
}
