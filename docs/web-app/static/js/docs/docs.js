/*
  What the shell's templates read. docs.html renders the sidebar and the page
  with EHTML, and its ${...} expressions see globals, so the sitemap and the page
  the URL names are put there. This has to run before '#ehtml/main' activates the
  body, which is why docs.html imports it right before.

  There is no router: every link is a page load, and every /docs/... URL is this
  same shell (see docs/web-app/worker.js).
*/

import descriptions from '#docs/descriptions.js'
import { sitemap, pageByPath } from '#docs/sitemap.js'

const currentPage = pageByPath(window.location.pathname)

window.sitemap = sitemap
// null when the URL names no page; the shell says so instead of the page
window.currentPage = currentPage

/*
  One tag in the head, made if docs.html doesn't have it. docs.html is every
  page, so it can't name one of them itself: the page's own address, title
  and description are put here, and the prerendered snapshot each crawler gets
  keeps them.
*/
function headTag(selector, html, attribute, value) {
  let tag = document.head.querySelector(selector)
  if (!tag) {
    document.head.insertAdjacentHTML('beforeend', html)
    tag = document.head.lastElementChild
  }
  tag.setAttribute(attribute, value)
}

if (currentPage) {
  document.title = `${currentPage.title} — MuSemantiQ docs`
  /*
    /docs on its own is the first page of the sitemap. It is given a real URL so
    that reloading, or sharing what is on screen, names the page being read.
  */
  if (window.location.pathname !== currentPage.url) {
    window.history.replaceState({}, '', currentPage.url + window.location.search + window.location.hash)
  }
  const address = window.location.origin + currentPage.url
  headTag('link[rel="canonical"]', '<link rel="canonical">', 'href', address)
  headTag('meta[property="og:url"]', '<meta property="og:url">', 'content', address)
  headTag('meta[property="og:title"]', '<meta property="og:title">', 'content', document.title)
  const description = descriptions[currentPage.ref]
  // without one, the general description of docs.html stays
  if (description) {
    headTag('meta[name="description"]', '<meta name="description">', 'content', description)
    headTag('meta[property="og:description"]', '<meta property="og:description">', 'content', description)
  }
} else {
  document.title = 'No such page — MuSemantiQ docs'
  // nothing to load, so no loading beam (docs.html starts with one)
  document.body.removeAttribute('data-loading')
}
