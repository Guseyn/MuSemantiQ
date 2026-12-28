const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
const MAXIMAL_ROWS = 100

export const PERIODS = ['day', 'week', 'two-weeks', 'month', 'six-months', 'year', 'all']

/**
 * Everything the dashboard shows for a period:
 *   points   the graph: views and visitors by hour, day, week or month
 *   tables   pages, sources, referrers, countries, browsers: { name, count, visitors }
 */
export function reportOf(db, { period, utcOffset, now }) {
  const { step, starts } = pointsOf({ period, utcOffset, now, firstVisitAt: firstVisitAt(db) || now })
  const from = starts[0]
  const inPoint = db.prepare(/*sql*/`
    SELECT
      COUNT(*) AS views,
      COUNT(DISTINCT visitor) AS visitors
    FROM visits
    WHERE time >= ?
      AND time < ?
  `)
  const totals = db.prepare(/*sql*/`
    SELECT
      COUNT(*) AS views,
      COUNT(DISTINCT visitor) AS visitors,
      COUNT(source) AS visits
    FROM visits
    WHERE time >= ?
  `).get(from)
  return {
    period,
    step,
    from,
    totals,
    points: starts.map((start, i) => ({ start, ...inPoint.get(start, i + 1 < starts.length ? starts[i + 1] : now + 1) })),
    pages: table(db, 'page', from),
    sources: table(db, 'source', from),
    referrers: table(db, 'referrer', from),
    countries: table(db, 'country', from, { withUnknown: true }),
    browsers: table(db, 'browser', from)
  }
}

function firstVisitAt(db) {
  return db.prepare(/*sql*/`
    SELECT
      MIN(time) AS time
    FROM visits
  `).get().time
}

function table(db, column, from, { withUnknown = false } = {}) {
  return db.prepare(/*sql*/`
    SELECT
      ${column} AS name,
      COUNT(*) AS count,
      COUNT(DISTINCT visitor) AS visitors
    FROM visits
    WHERE time >= ?
      ${withUnknown ? '' : `AND ${column} IS NOT NULL`}
    GROUP BY ${column}
    ORDER BY
      count DESC,
      name
    LIMIT ${MAXIMAL_ROWS}
  `).all(from)
}

/**
 * When the points of the graph start. Days start at the reader's midnight; their offset
 * from UTC is the one of today, so around a clock change old days start an hour off.
 */
export function pointsOf({ period, utcOffset, now, firstVisitAt }) {
  const offset = utcOffset * 60 * 1000
  const today = Math.floor((now + offset) / DAY) * DAY - offset
  const lastDays = (days) => today - (days - 1) * DAY
  switch (period) {
    case 'day': {
      const thisHour = Math.floor(now / HOUR) * HOUR
      return { step: 'hour', starts: every(HOUR, thisHour - 23 * HOUR, now) }
    }
    case 'week':
      return { step: 'day', starts: every(DAY, lastDays(7), now) }
    case 'two-weeks':
      return { step: 'day', starts: every(DAY, lastDays(14), now) }
    case 'month':
      return { step: 'day', starts: every(DAY, lastDays(30), now) }
    case 'six-months':
      return { step: 'week', starts: every(7 * DAY, lastDays(26 * 7), now) }
    case 'year':
      return { step: 'week', starts: every(7 * DAY, lastDays(52 * 7), now) }
    default: {
      const firstDay = Math.floor((firstVisitAt + offset) / DAY) * DAY - offset
      const days = (today - firstDay) / DAY + 1
      if (days <= 1) {
        return { step: 'hour', starts: every(HOUR, firstDay, now) }
      }
      if (days <= 62) {
        return { step: 'day', starts: every(DAY, firstDay, now) }
      }
      if (days <= 365) {
        return { step: 'week', starts: every(7 * DAY, firstDay, now) }
      }
      return { step: 'month', starts: months(firstDay, now, offset) }
    }
  }
}

function every(length, from, now) {
  const starts = []
  for (let start = from; start <= now; start += length) {
    starts.push(start)
  }
  return starts
}

// The first one starts on the first day of the period, the others on the 1st of the month
function months(from, now, offset) {
  const starts = [from]
  const first = new Date(from + offset)
  for (let i = 1; ; i++) {
    const start = Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + i, 1) - offset
    if (start > now) {
      return starts
    }
    starts.push(start)
  }
}
