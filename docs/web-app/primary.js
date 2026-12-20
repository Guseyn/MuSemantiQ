import runtime from '#docs-nodes/runtime.js'
import updateDocsCacheVersions from './cacheVersions.js'

// Caching (useCache in the env file, on in prod): see cacheVersions.js
if (runtime.config.useCache) {
  await updateDocsCacheVersions()
}
