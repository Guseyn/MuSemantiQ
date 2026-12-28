// The analytics dashboard (/html/analytics.html): the period and the section are in the
// address, #pages?period=month for example, so a reload or a bookmark keeps them.

const SECTIONS = ['overview', 'views', 'pages', 'sources', 'referrers', 'countries', 'browsers']

const PERIODS = [
  { name: 'day', title: 'Day', description: 'the last 24 hours' },
  { name: 'week', title: 'Week', description: 'the last 7 days' },
  { name: 'two-weeks', title: '2 weeks', description: 'the last 14 days' },
  { name: 'month', title: 'Month', description: 'the last 30 days' },
  { name: 'six-months', title: '6 months', description: 'the last 26 weeks' },
  { name: 'year', title: 'Year', description: 'the last 52 weeks' },
  { name: 'all', title: 'All time', description: 'since the first visit' }
]

const COUNTRY_NAMES = new Intl.DisplayNames(undefined, { type: 'region' })

function section() {
  const name = window.location.hash.slice(1).split('?')[0]
  return SECTIONS.includes(name) ? name : 'overview'
}

function period() {
  const name = new URLSearchParams(window.location.hash.split('?')[1]).get('period')
  return PERIODS.find(p => p.name === name) || PERIODS[1]
}

function reportUrl() {
  // minutes ahead of UTC: days start at midnight here
  return `/analytics/report?period=${period().name}&utcOffset=${-new Date().getTimezoneOffset()}`
}

function loadReport() {
  document.getElementById('report').setAttribute('data-loading', '')
  document.getElementById('report-json').trigger()
}

function choosePeriod(name) {
  window.location.hash = `${section()}?period=${name}`
}

function showSection() {
  document.body.setAttribute('data-section', section())
  document.querySelectorAll('e-sidebar nav a').forEach(link => {
    const name = link.getAttribute('data-section-link')
    link.setAttribute('href', `#${name}?period=${period().name}`)
    link.setAttribute('data-selected', String(name === section()))
  })
  document.querySelectorAll('[data-period]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.getAttribute('data-period') === period().name))
  })
}

function showReport(response) {
  document.getElementById('report').removeAttribute('data-loading')
  if (response.statusCode === 401) {
    document.body.setAttribute('data-state', 'signed-out')
    document.querySelector('#sign-in-form input').focus()
    return
  }
  document.body.setAttribute('data-state', 'signed-in')
  if (response.statusCode !== 200) {
    showErrorToast(response.body.error)
    return
  }
  mapToTemplate('#report-template', response.body)
}

function showErrorToast(error) {
  document.querySelector('body > e-toast[data-type="error"]').open(error)
}

async function signOut() {
  await fetch('/analytics/session', { method: 'DELETE' })
  window.location.reload()
}

/* ──────────────── What the templates show ──────────────── */

/** The tables of a report, in the order of the sidebar */
function tablesOf(report) {
  return [
    { section: 'pages', title: 'Pages', column: 'Page', count: 'Views', rows: report.pages, nameOf: pageName },
    { section: 'sources', title: 'Sources', column: 'Came from', count: 'Visits', rows: report.sources, nameOf: name => name },
    { section: 'referrers', title: 'Referrers', column: 'Page with the link', count: 'Visits', rows: report.referrers, nameOf: pageName },
    { section: 'countries', title: 'Countries', column: 'Country', count: 'Views', rows: report.countries, nameOf: countryName },
    { section: 'browsers', title: 'Browsers', column: 'Browser', count: 'Views', rows: report.browsers, nameOf: name => name }
  ]
}

function pageName(name) {
  try {
    return decodeURI(name)
  } catch {
    return name
  }
}

function countryName(code) {
  return code ? COUNTRY_NAMES.of(code) : 'Unknown'
}

/** How long the bar of a row is, next to the longest one */
function shareOf(count, rows, key = 'count') {
  const longest = Math.max(...rows.map(row => row[key]))
  return longest ? count / longest * 100 : 0
}

function formatNumber(number) {
  return number.toLocaleString()
}

/** The name of a point of the graph: an hour, a day, a week or a month */
function pointName({ start }, step, { isShort = false } = {}) {
  const date = new Date(start)
  const day = { month: 'short', day: 'numeric' }
  if (step === 'hour') {
    const time = { hour: '2-digit', minute: '2-digit' }
    return date.toLocaleString(undefined, isShort ? time : { ...day, ...time })
  }
  if (step === 'day') {
    return date.toLocaleDateString(undefined, isShort ? day : { weekday: 'short', ...day })
  }
  if (step === 'week') {
    const end = new Date(start)
    end.setDate(end.getDate() + 6)
    return isShort ? date.toLocaleDateString(undefined, day) : new Intl.DateTimeFormat(undefined, { ...day, year: 'numeric' }).formatRange(date, end)
  }
  return date.toLocaleDateString(undefined, isShort ? { month: 'short' } : { month: 'long', year: 'numeric' })
}

let shownPeriod = null

window.addEventListener('hashchange', () => {
  showSection()
  if (document.body.getAttribute('data-state') === 'signed-in' && shownPeriod !== period().name) {
    loadReport()
  }
  shownPeriod = period().name
  window.scrollTo(0, 0)
})

document.addEventListener('DOMContentLoaded', () => {
  shownPeriod = period().name
  showSection()
})
