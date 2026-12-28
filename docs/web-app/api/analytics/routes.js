import endpoint from '#docs-nodes/endpoint.js'

import recordVisit from './recordVisit.js'
import signIn from './signIn.js'
import signOut from './signOut.js'
import getReport from './getReport.js'
import getDashboard from './getDashboard.js'

/**
 * Analytics (copied from the deployer: web-app/templates/analytics). It is spread into
 * the api of worker.js. The visits are kept in docs/web-app/data/analytics.sqlite.
 *
 * @returns {import('#docs-nodes/types.js').NodesEndpoint[]}
 */
export default function analyticsEndpoints() {
  return [
    // sent by /js/visits.js from the pages
    endpoint('/visits', 'POST', recordVisit),

    // the dashboard: /html/analytics.html
    endpoint('/html/analytics.html', 'GET', getDashboard),
    endpoint('/analytics/session', 'POST', signIn),
    endpoint('/analytics/session', 'DELETE', signOut),
    endpoint('/analytics/report?period&utcOffset', 'GET', getReport)
  ]
}
