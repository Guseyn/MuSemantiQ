/*
  Run in the container after a git pull (the deploy's git-pull script runs
  `npm run pull:prod`): the pull reset the static files, so with caching on
  their URLs get their ?v= again (see cacheVersions.js). The app keeps running.
*/
import fs from 'fs'
import setupFileLogging from '#docs-nodes/setupFileLogging.js'
import updateDocsCacheVersions from './cacheVersions.js'

process.env.ENV = process.env.ENV || 'local'
const config = JSON.parse(fs.readFileSync(`./docs/web-app/env/${process.env.ENV}.json`, 'utf-8'))

if (config.useCache) {
  // into output.log in prod, like the app itself (main.js)
  setupFileLogging(process.env.ENV === 'prod' ? './output.log' : undefined)
  await updateDocsCacheVersions()
}
