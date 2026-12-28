import openDatabase from './lib/database.js'
import { BadRequestError, streamErrorResponse, streamSuccessResponse } from './lib/http.js'
import { signedInOrThrow401 } from './lib/session.js'
import { PERIODS, reportOf } from './lib/report.js'

// GET /analytics/report?period=week&utcOffset=60
//
// utcOffset: minutes the reader's clock is ahead of UTC, so days start at their midnight
export default async function ({ stream, headers, queries }) {
  try {
    signedInOrThrow401(headers)
    const period = queries.period || 'week'
    const utcOffset = Number(queries.utcOffset || 0)
    if (!PERIODS.includes(period)) {
      throw new BadRequestError(`period is one of: ${PERIODS.join(', ')}`)
    }
    if (!Number.isInteger(utcOffset) || Math.abs(utcOffset) > 14 * 60) {
      throw new BadRequestError('utcOffset is a number of minutes')
    }
    streamSuccessResponse(stream, reportOf(openDatabase(), { period, utcOffset, now: Date.now() }))
  } catch (error) {
    streamErrorResponse(stream, error)
  }
}
