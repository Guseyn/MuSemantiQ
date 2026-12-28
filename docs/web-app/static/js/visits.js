// Counts the views of this page: <script defer src="/js/visits.js"></script> in its <head>.
// Copied from the deployer (Analytics page). It sets no cookies and saves nothing in the
// browser. The numbers are at /html/analytics.html.
{
  // read now: the page can change its own address later
  const source = new URLSearchParams(window.location.search).get('utm_source')
  let countedPage = null
  let timer = null

  // Where the visit came from is known only once: a reload, or the back button, isn't a new visit
  const isEntry = () => {
    const navigation = performance.getEntriesByType('navigation')[0]
    return countedPage === null && !(navigation && ['reload', 'back_forward'].includes(navigation.type))
  }

  const countPage = () => {
    const page = window.location.pathname
    if (page === countedPage) {
      return
    }
    const visit = {
      page,
      isEntry: isEntry(),
      referrer: document.referrer,
      source,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
    }
    countedPage = page
    navigator.sendBeacon('/visits', JSON.stringify(visit))
  }

  // after a moment, because /docs, for example, can replace its address with /docs/start
  const countPageSoon = () => {
    clearTimeout(timer)
    timer = setTimeout(countPage, 300)
  }

  // browsers driven by scripts (tests, prerendering for search engines) are not visitors
  if (!navigator.webdriver) {
    // pages that open without a reload
    for (const method of ['pushState', 'replaceState']) {
      const original = window.history[method]
      window.history[method] = function (...args) {
        original.apply(this, args)
        countPageSoon()
      }
    }
    window.addEventListener('popstate', countPageSoon)

    // a page the browser loads in advance is a visit only when it's shown
    if (document.prerendering) {
      document.addEventListener('prerenderingchange', countPageSoon, { once: true })
    } else {
      countPageSoon()
    }
  }
}
