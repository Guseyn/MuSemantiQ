import openDatabase from './lib/database.js'
import { jsonBody, streamEmptyResponse, streamErrorResponse } from './lib/http.js'
import { addressOf, dailyCode } from './lib/visitor.js'
import browserOf, { isBot } from './lib/browser.js'
import countryOf from './lib/country.js'
import sourceOf from './lib/source.js'
import pageOf from './lib/page.js'

const MAXIMAL_VISITS_PER_MINUTE = 60

// POST /visits { page, isEntry, referrer, source, timeZone }
//
// One page view. No cookies, and no address or user agent is saved: a visitor is
// a code that can't be turned back into them (see lib/visitor.js).
export default async function ({ stream, headers }) {
  try {
    const visit = await jsonBody(stream)
    const page = pageOf(visit.page)
    const userAgent = String(headers['user-agent'] || '')
    if (isBot(userAgent) || !isFromThisSite(headers)) {
      streamEmptyResponse(stream)
      return
    }

    const db = openDatabase()
    const time = Date.now()
    const visitor = dailyCode(db, `${addressOf(stream)}|${userAgent}`, time)
    const { count } = db.prepare(/*sql*/`
      SELECT
        COUNT(*) AS count
      FROM visits
      WHERE visitor = ?
        AND time > ?
    `).get(visitor, time - 60000)
    if (count < MAXIMAL_VISITS_PER_MINUTE) {
      const { source, referrer } = sourceOf(visit, headers[':authority'])
      db.prepare(/*sql*/`
        INSERT INTO visits (
          time,
          page,
          visitor,
          source,
          referrer,
          country,
          browser
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(time, page, visitor, source, referrer, countryOf(visit.timeZone), browserOf(headers))
    }
    streamEmptyResponse(stream)
  } catch (error) {
    streamErrorResponse(stream, error)
  }
}

// browsers say where a request comes from; the old ones that don't are let in
function isFromThisSite(headers) {
  const site = headers['sec-fetch-site']
  return site === undefined || site === 'same-origin'
}
