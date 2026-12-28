import fs from 'fs'
import path from 'path'

const DASHBOARD_FILE = path.join('docs/web-app', 'static', 'html', 'analytics.html')

// GET /html/analytics.html
//
// An endpoint, because not every app serves all of its html folder. The page itself
// has no numbers in it: it asks /analytics/report, which needs the password.
export default async function ({ stream }) {
  const html = await fs.promises.readFile(DASHBOARD_FILE)
  stream.respond({
    ':status': 200,
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-cache',
    'x-robots-tag': 'noindex'
  })
  stream.end(html)
}
